/**
 * All business time is computed from the trusted server clock, expressed in the
 * restaurant's fixed IST timezone (UTC+05:30). We avoid Intl/timezone drift by
 * using a fixed offset and UTC accessors on an adjusted Date.
 */

export const BUSINESS_TZ_OFFSET_MINUTES = 330; // Asia/Kolkata

export function nowBusiness(): Date {
  return new Date(Date.now() + BUSINESS_TZ_OFFSET_MINUTES * 60_000);
}

export function fromBusinessWallClock(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm, 0, 0));
}

export function businessDate(value: Date = nowBusiness()): string {
  const y = value.getUTCFullYear();
  const m = String(value.getUTCMonth() + 1).padStart(2, "0");
  const d = String(value.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function businessTime(value: Date = nowBusiness()): string {
  const hh = String(value.getUTCHours()).padStart(2, "0");
  const mm = String(value.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function businessDateTimeISO(value: Date = nowBusiness()): string {
  return `${businessDate(value)}T${businessTime(value)}`;
}

export function addMinutes(date: string, time: string, minutes: number): { date: string; time: string } {
  const wall = fromBusinessWallClock(date, time);
  const shifted = new Date(wall.getTime() + minutes * 60_000);
  return { date: businessDate(shifted), time: businessTime(shifted) };
}

export function addDays(date: string, days: number): string {
  const wall = fromBusinessWallClock(date, "00:00");
  return businessDate(new Date(wall.getTime() + days * 86_400_000));
}

/** Minutes since Unix epoch for a business wall-clock date+time. Used for overlap math. */
export function toEpochMinutes(date: string, time: string): number {
  return Math.floor(fromBusinessWallClock(date, time).getTime() / 60_000);
}

export function minutesBetween(aDate: string, aTime: string, bDate: string, bTime: string): number {
  return toEpochMinutes(bDate, bTime) - toEpochMinutes(aDate, aTime);
}

export function timeToMinutes(time: string): number {
  const [hh, mm] = time.split(":").map(Number);
  return hh * 60 + mm;
}

export function minutesToTime(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, "0");
  const mm = String(normalized % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const wall = fromBusinessWallClock(value, "00:00");
  return businessDate(wall) === value;
}

export function isValidTimeString(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const mins = timeToMinutes(value);
  return mins >= 0 && mins < 1440;
}

export function formatDisplayDate(date: string): string {
  const wall = fromBusinessWallClock(date, "00:00");
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(wall);
}

export function formatDisplayTime(time: string): string {
  const mins = timeToMinutes(time);
  const hh24 = Math.floor(mins / 60);
  const suffix = hh24 >= 12 ? "PM" : "AM";
  const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
  return `${String(hh12).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")} ${suffix}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
