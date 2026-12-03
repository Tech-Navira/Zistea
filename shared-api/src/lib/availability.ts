import { getDb, getSettings } from "./db";
import { calculatePrice } from "./pricing";
import type { Reservation, SlotAvailability, TableAvailability, TableLabel } from "./types";
import {
  addDays,
  addMinutes,
  businessDate,
  businessTime,
  formatDisplayDate,
  isValidDateString,
  isValidTimeString,
  minutesBetween,
  timeToMinutes,
  toEpochMinutes,
} from "./time";

export const BLOCKING_STATUSES = ["pending_payment", "confirmed", "arrived", "occupied"] as const;

export function getActiveTables(db = getDb()) {
  return db.prepare("SELECT * FROM tables WHERE is_active = 1 ORDER BY sort_order").all() as unknown as Array<{
    id: string; label: TableLabel; sort_order: number;
  }>;
}

export interface AvailabilityInput {
  date: string;
  arrivalTime: string;
  durationMin: number;
  online?: boolean;
}

export interface AvailabilityResult extends SlotAvailability {
  exitTime: string;
  price: number;
}

export function checkAvailability(input: AvailabilityInput, db = getDb()): AvailabilityResult {
  const settings = getSettings(db);
  const { date, arrivalTime, durationMin, online = true } = input;

  const base = {
    date, arrivalTime, durationMin, exitTime: "", tables: [] as TableAvailability[], open: false, message: "", price: 0,
  };

  if (!isValidDateString(date)) return { ...base, message: "Enter a valid date." };
  if (!isValidTimeString(arrivalTime)) return { ...base, message: "Enter a valid arrival time." };
  if (!Number.isInteger(durationMin) || durationMin < settings.baseDuration || durationMin > 360) {
    return { ...base, message: `Choose a duration of at least ${settings.baseDuration} minutes.` };
  }

  const exit = addMinutes(date, arrivalTime, durationMin);
  const exitTime = exit.time;
  const arrivalMins = timeToMinutes(arrivalTime);

  if (arrivalMins < timeToMinutes(settings.openingTime) || arrivalMins >= timeToMinutes(settings.closingTime)) {
    return { ...base, exitTime, message: `Arrival must be between ${settings.openingTime} and ${settings.closingTime}.` };
  }
  if (exit.date !== date && timeToMinutes(exitTime) > 0) {
    return { ...base, exitTime, message: "Your reservation must finish before closing time." };
  }
  if (toEpochMinutes(exit.date, exitTime) <= toEpochMinutes(date, arrivalTime)) {
    return { ...base, exitTime, message: "Invalid time range." };
  }
  if (timeToMinutes(exitTime) > timeToMinutes(settings.closingTime) && exit.date === date) {
    return { ...base, exitTime, message: `Your reservation must finish by ${settings.closingTime}.` };
  }

  const today = businessDate();
  if (date < today) return { ...base, exitTime, message: "That date has already passed." };
  if (date > addDays(today, settings.advanceBookingDays)) {
    return { ...base, exitTime, message: `Bookings are open ${settings.advanceBookingDays} days in advance.` };
  }

  if (online) {
    const nowMinutes = toEpochMinutes(businessDate(), businessTime());
    const arrivalEpoch = toEpochMinutes(date, arrivalTime);
    if (arrivalEpoch - nowMinutes < settings.onlineCutoffMinutes) {
      return {
        ...base, exitTime,
        message: `Online booking closes ${settings.onlineCutoffMinutes} minutes before arrival. Please call us for a last-minute table.`,
      };
    }
  }

  const startEpoch = toEpochMinutes(date, arrivalTime);
  const endEpoch = toEpochMinutes(exit.date, exitTime);

  // Look one day either side to catch reservations that run past midnight.
  const candidateRows = db.prepare(
    `SELECT table_id, date, arrival_time, exit_time FROM reservations
     WHERE date IN (?, ?, ?) AND status IN (${BLOCKING_STATUSES.map(() => "?").join(",")})`,
  ).all(addDays(date, -1), date, addDays(date, 1), ...BLOCKING_STATUSES) as unknown as Pick<Reservation, "table_id" | "date" | "arrival_time" | "exit_time">[];

  const busy = new Set<string>();
  for (const row of candidateRows) {
    const existingStart = toEpochMinutes(row.date, row.arrival_time);
    const existingEnd = toEpochMinutes(row.date, row.exit_time);
    if (existingStart < endEpoch && existingEnd > startEpoch) busy.add(row.table_id);
  }

  const tables: TableAvailability[] = getActiveTables(db).slice(0, settings.activeTables).map((table) => ({
    tableId: table.id,
    label: table.label,
    available: !busy.has(table.id),
    reason: busy.has(table.id) ? "Reserved for this time" : undefined,
  }));

  const price = calculatePrice(durationMin, {
    baseDuration: settings.baseDuration,
    basePrice: settings.basePrice,
    incrementMinutes: settings.incrementMinutes,
    incrementPrice: settings.incrementPrice,
    currency: settings.currency,
  }).total;

  return {
    date,
    arrivalTime,
    durationMin,
    exitTime,
    tables,
    open: tables.some((t) => t.available),
    message: tables.some((t) => t.available)
      ? `${formatDisplayDate(date)} · ${arrivalTime}–${exitTime} · ${minutesBetween(date, arrivalTime, exit.date, exitTime)} min`
      : "All tables are reserved for this slot. Try another time.",
    price,
  };
}
