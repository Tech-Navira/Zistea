/**
 * Reservation domain service. Every critical operation runs inside a SQLite
 * BEGIN IMMEDIATE transaction and re-checks server-side business rules.
 */
import crypto from "node:crypto";
import { getDb, getSettings, newId, transaction } from "./db";
import { checkAvailability, getActiveTables } from "./availability";
import { calculatePrice, configFromSettings } from "./pricing";
import { logActivity } from "./auth";
import type {
  Payment,
  PaymentMethod,
  PublicReservation,
  Reservation,
  ReservationStatus,
  SessionUser,
} from "./types";
import {
  addDays,
  addMinutes,
  businessDate,
  businessTime,
  nowBusiness,
  toEpochMinutes,
} from "./time";
import { buildUpiIntent } from "./upi";

const PAYMENT_HOLD_MINUTES = 15;
const BLOCKING = ["pending_payment", "confirmed", "arrived", "occupied"];

export interface CreateReservationInput {
  date: string;
  arrivalTime: string;
  durationMin: number;
  tableId: string;
  name: string;
  mobile: string;
  occasion?: string | null;
  specialRequest?: string | null;
  source: "online" | "staff" | "admin";
  paymentMethod?: PaymentMethod;
}

export interface CreateReservationResult {
  reservation: PublicReservation;
  price: ReturnType<typeof calculatePrice>;
  upi: Awaited<ReturnType<typeof buildUpiIntent>>;
}

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

function makeRef(db: ReturnType<typeof getDb>): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const ref = `ZST-${crypto.randomInt(100000, 1000000)}`;
    const exists = db.prepare("SELECT 1 FROM reservations WHERE booking_ref = ?").get(ref);
    if (!exists) return ref;
  }
  throw new Error("Unable to generate a booking reference.");
}

function publicRow(db: ReturnType<typeof getDb>, id: string): PublicReservation {
  const row = db.prepare(
    `SELECT r.*, t.label AS table_label FROM reservations r JOIN tables t ON t.id = r.table_id WHERE r.id = ?`,
  ).get(id) as unknown as (Reservation & { table_label: PublicReservation["table_label"] }) | undefined;
  if (!row) throw new Error("Reservation not found.");
  const payments = db.prepare("SELECT * FROM payments WHERE reservation_id = ? ORDER BY created_at DESC").all(id) as unknown as Payment[];
  const refunds = db.prepare("SELECT * FROM refunds WHERE reservation_id = ? ORDER BY created_at DESC").all(id) as unknown as PublicReservation["refunds"];
  const notifications = db.prepare(
    "SELECT * FROM whatsapp_notifications WHERE reservation_id = ? ORDER BY created_at DESC",
  ).all(id) as unknown as PublicReservation["notifications"];
  return { ...row, payments, refunds, notifications };
}

export async function createReservation(input: CreateReservationInput): Promise<CreateReservationResult> {
  const mobile = normalizeMobile(input.mobile);
  if (mobile.length !== 10) throw new Error("Enter a valid 10-digit mobile number.");
  if (!input.name.trim() || input.name.trim().length < 2) throw new Error("Enter the guest's name.");
  if (!["online", "staff", "admin"].includes(input.source)) throw new Error("Invalid booking source.");

  const { reservation, price, upiId, businessName } = transaction((db) => {
    const settings = getSettings(db);
    const online = input.source === "online";
    const availability = checkAvailability(
      { date: input.date, arrivalTime: input.arrivalTime, durationMin: input.durationMin, online },
      db,
    );
    if (!availability.open) throw new Error(availability.message);
    const table = availability.tables.find((t) => t.tableId === input.tableId && t.available);
    if (!table) throw new Error("That table is no longer available for this slot. Please choose another.");

    const price = calculatePrice(input.durationMin, configFromSettings(settings));
    const now = nowBusiness().toISOString();
    const id = newId("res_");
    const ref = makeRef(db);

    let customer = db.prepare("SELECT id FROM customers WHERE mobile = ? ORDER BY created_at LIMIT 1").get(mobile) as { id: string } | undefined;
    if (!customer) {
      const customerId = newId("cus_");
      db.prepare("INSERT INTO customers (id,name,mobile,created_at) VALUES (?,?,?,?)").run(customerId, input.name.trim(), mobile, now);
      customer = { id: customerId };
    }

    const staffInstant = input.source !== "online";
    const status: ReservationStatus = staffInstant ? "confirmed" : "pending_payment";
    const paymentStatus = staffInstant ? "verified" : "pending";

    db.prepare(
      `INSERT INTO reservations
        (id,booking_ref,branch_id,table_id,customer_id,customer_name,customer_mobile,date,arrival_time,duration_min,exit_time,advance_amount,status,payment_status,occasion,special_request,internal_notes,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id, ref, "zistea-kakadev", input.tableId, customer.id, input.name.trim(), mobile,
      input.date, input.arrivalTime, input.durationMin, availability.exitTime, price.total,
      status, paymentStatus, input.occasion?.trim() || null, input.specialRequest?.trim() || null,
      staffInstant ? `Created by ${input.source}` : null, now, now,
    );

    const paymentId = newId("pay_");
    db.prepare(
      `INSERT INTO payments (id,reservation_id,amount,method,utr,reference,status,screenshot_note,created_at,verified_at,verified_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      paymentId, id, price.total, staffInstant ? (input.paymentMethod ?? "cash") : "upi",
      staffInstant ? "STAFF" : null, null, staffInstant ? "verified" : "pending", null, now,
      staffInstant ? now : null, staffInstant ? `${input.source} instant` : null,
    );

    db.prepare(
      `INSERT INTO whatsapp_notifications (id,reservation_id,template,recipient,status,scheduled_for,sent_at,error,payload,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      newId("ntf_"), id, "booking_confirmation", mobile,
      settings.demoMode ? "scheduled" : "scheduled", now, null, null,
      JSON.stringify({ ref, name: input.name.trim(), date: input.date, arrival: input.arrivalTime, table: table.label }),
      now,
    );

    logActivity("reservation.created", "reservations", input.source === "online" ? "Customer" : input.source, id, { ref, table: table.label, amount: price.total });

    return { reservation: publicRow(db, id), price, upiId: settings.upiId, businessName: settings.businessName };
  });

  const upi = await buildUpiIntent({
    upiId,
    merchant: businessName,
    amount: price.total,
    note: "ZISTEA Table Reservation",
    bookingRef: reservation.booking_ref,
  });
  return { reservation, price, upi };
}

export function lookupBooking(reference: string, mobile: string): PublicReservation | null {
  const db = getDb();
  const ref = reference.trim().toUpperCase();
  const phone = normalizeMobile(mobile);
  const row = db.prepare(
    "SELECT id FROM reservations WHERE booking_ref = ? AND customer_mobile = ?",
  ).get(ref, phone) as { id: string } | undefined;
  return row ? publicRow(db, row.id) : null;
}

export function getReservation(id: string): PublicReservation | null {
  try {
    return publicRow(getDb(), id);
  } catch {
    return null;
  }
}

export function listReservations(filters: {
  from?: string; to?: string; status?: string; search?: string; limit?: number;
} = {}): PublicReservation[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];
  if (filters.from) { clauses.push("r.date >= ?"); params.push(filters.from); }
  if (filters.to) { clauses.push("r.date <= ?"); params.push(filters.to); }
  if (filters.status && filters.status !== "all") { clauses.push("r.status = ?"); params.push(filters.status); }
  if (filters.search) {
    clauses.push("(r.booking_ref LIKE ? OR r.customer_name LIKE ? OR r.customer_mobile LIKE ?)");
    const like = `%${filters.search}%`;
    params.push(like, like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db.prepare(
    `SELECT r.id FROM reservations r ${where} ORDER BY r.date DESC, r.arrival_time DESC LIMIT ?`,
  ).all(...params, Math.min(filters.limit ?? 200, 500)) as { id: string }[];
  return rows.map((row) => publicRow(db, row.id));
}

export function updateReservationStatus(id: string, status: ReservationStatus, actor: SessionUser): PublicReservation {
  return transaction((db) => {
    const current = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as Reservation | undefined;
    if (!current) throw new Error("Reservation not found.");
    const allowed: ReservationStatus[] = ["pending_payment", "confirmed", "arrived", "occupied", "completed", "cancelled", "no_show"];
    if (!allowed.includes(status)) throw new Error("Invalid status.");
    if (current.status === "cancelled" || current.status === "no_show") throw new Error("This booking is already closed.");
    db.prepare("UPDATE reservations SET status = ?, updated_at = ? WHERE id = ?").run(status, nowBusiness().toISOString(), id);
    logActivity("reservation.status", "reservations", actor, id, { from: current.status, to: status, ref: current.booking_ref });
    return publicRow(db, id);
  });
}

export function extendReservation(id: string, extraMinutes: number, actor: SessionUser): PublicReservation {
  if (!Number.isInteger(extraMinutes) || extraMinutes <= 0 || extraMinutes > 240) throw new Error("Choose 1–240 extra minutes.");
  return transaction((db) => {
    const settings = getSettings(db);
    const current = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as Reservation | undefined;
    if (!current) throw new Error("Reservation not found.");
    if (["cancelled", "no_show", "completed"].includes(current.status)) throw new Error("This booking cannot be extended.");

    const newDuration = current.duration_min + extraMinutes;
    const newExit = addMinutes(current.date, current.arrival_time, newDuration);
    if (toEpochMinutes(newExit.date, newExit.time) > toEpochMinutes(current.date, settings.closingTime) + 6 * 60) {
      throw new Error("Extension exceeds the maximum allowed stay.");
    }
    const conflicts = db.prepare(
      `SELECT booking_ref FROM reservations WHERE table_id = ?
       AND id != ? AND status IN (${BLOCKING.map(() => "?").join(",")})
       AND date IN (?, ?, ?)`,
    ).all(
      current.table_id, id, ...BLOCKING, addDays(current.date, -1), current.date, addDays(current.date, 1),
    ) as { booking_ref: string }[];
    for (const row of conflicts) {
      // Re-check exact overlap in JS (date strings across midnight).
      const other = db.prepare("SELECT date, arrival_time, exit_time FROM reservations WHERE booking_ref = ?").get(row.booking_ref) as { date: string; arrival_time: string; exit_time: string };
      const a = toEpochMinutes(current.date, current.arrival_time);
      const b = toEpochMinutes(newExit.date, newExit.time);
      const c = toEpochMinutes(other.date, other.arrival_time);
      const d = toEpochMinutes(other.date, other.exit_time);
      if (c < b && d > a) throw new Error(`Extension conflicts with ${row.booking_ref}.`);
    }

    const oldTotal = calculatePrice(current.duration_min, configFromSettings(settings)).total;
    const newPrice = calculatePrice(newDuration, configFromSettings(settings));
    const difference = Math.max(0, newPrice.total - oldTotal);
    const now = nowBusiness().toISOString();
    db.prepare("UPDATE reservations SET duration_min = ?, exit_time = ?, advance_amount = ?, updated_at = ? WHERE id = ?")
      .run(newDuration, newExit.time, newPrice.total, now, id);
    if (difference > 0) {
      db.prepare(
        `INSERT INTO payments (id,reservation_id,amount,method,utr,reference,status,screenshot_note,created_at,verified_at,verified_by)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(newId("pay_"), id, difference, "cash", "EXTENSION", null, "verified", "Extension charge", now, now, actor.name);
    }
    logActivity("reservation.extended", "reservations", actor, id, { ref: current.booking_ref, extraMinutes, charge: difference });
    return publicRow(db, id);
  });
}

export function submitUtr(id: string, utr: string, note?: string): PublicReservation {
  const clean = utr.trim().toUpperCase();
  if (!/^[A-Z0-9]{8,30}$/.test(clean)) throw new Error("Enter a valid UPI transaction reference (UTR).");
  return transaction((db) => {
    const payment = db.prepare(
      "SELECT * FROM payments WHERE reservation_id = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1",
    ).get(id) as unknown as Payment | undefined;
    if (!payment) throw new Error("No pending payment found for this booking.");
    db.prepare("UPDATE payments SET utr = ?, screenshot_note = ? WHERE id = ?").run(clean, note?.trim() || null, payment.id);
    logActivity("payment.utr_submitted", "payments", "Customer", id, { utr: clean });
    return publicRow(db, id);
  });
}

export function verifyPayment(paymentId: string, actor: SessionUser, utr?: string): void {
  transaction((db) => {
    const payment = db.prepare("SELECT * FROM payments WHERE id = ?").get(paymentId) as unknown as Payment | undefined;
    if (!payment) throw new Error("Payment not found.");
    if (payment.status === "verified") throw new Error("Payment already verified.");
    const now = nowBusiness().toISOString();
    db.prepare("UPDATE payments SET status = 'verified', verified_at = ?, verified_by = ?, utr = COALESCE(?, utr) WHERE id = ?")
      .run(now, actor.name, utr?.trim() || null, paymentId);
    const reservation = db.prepare("SELECT status FROM reservations WHERE id = ?").get(payment.reservation_id) as { status: ReservationStatus };
    if (reservation.status === "pending_payment") {
      db.prepare("UPDATE reservations SET status = 'confirmed', payment_status = 'verified', updated_at = ? WHERE id = ?")
        .run(now, payment.reservation_id);
    } else {
      db.prepare("UPDATE reservations SET payment_status = 'verified', updated_at = ? WHERE id = ?").run(now, payment.reservation_id);
    }
    logActivity("payment.verified", "payments", actor, payment.reservation_id, { amount: payment.amount, utr });
  });
}

export function rejectPayment(paymentId: string, actor: SessionUser): void {
  transaction((db) => {
    const payment = db.prepare("SELECT * FROM payments WHERE id = ?").get(paymentId) as unknown as Payment | undefined;
    if (!payment) throw new Error("Payment not found.");
    db.prepare("UPDATE payments SET status = 'rejected' WHERE id = ?").run(paymentId);
    logActivity("payment.rejected", "payments", actor, payment.reservation_id, { amount: payment.amount });
  });
}

export function recordStaffPayment(id: string, amount: number, method: PaymentMethod, actor: SessionUser): PublicReservation {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a valid amount.");
  return transaction((db) => {
    const reservation = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as Reservation | undefined;
    if (!reservation) throw new Error("Reservation not found.");
    const now = nowBusiness().toISOString();
    db.prepare(
      `INSERT INTO payments (id,reservation_id,amount,method,utr,reference,status,screenshot_note,created_at,verified_at,verified_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(newId("pay_"), id, amount, method, "STAFF", null, "verified", "Recorded by staff", now, now, actor.name);
    db.prepare("UPDATE reservations SET payment_status = 'verified', status = CASE WHEN status = 'pending_payment' THEN 'confirmed' ELSE status END, updated_at = ? WHERE id = ?")
      .run(now, id);
    logActivity("payment.recorded", "payments", actor, id, { amount, method });
    return publicRow(db, id);
  });
}

export function cancelReservation(id: string, actor: SessionUser | "Customer", reason: string): PublicReservation {
  return transaction((db) => {
    const current = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as Reservation | undefined;
    if (!current) throw new Error("Reservation not found.");
    if (["cancelled", "no_show", "completed"].includes(current.status)) throw new Error("This booking is already closed.");
    const now = nowBusiness().toISOString();
    db.prepare("UPDATE reservations SET status = 'cancelled', updated_at = ? WHERE id = ?").run(now, id);
    const verified = db.prepare("SELECT * FROM payments WHERE reservation_id = ? AND status = 'verified'").all(id) as unknown as Payment[];
    for (const payment of verified) {
      db.prepare(
        "INSERT INTO refunds (id,payment_id,reservation_id,amount,reason,status,created_at) VALUES (?,?,?,?,?,?,?)",
      ).run(newId("ref_"), payment.id, id, payment.amount, reason || "Guest cancellation", "pending", now);
    }
    const actorName = typeof actor === "string" ? actor : actor.name;
    logActivity("reservation.cancelled", "reservations", actorName, id, { ref: current.booking_ref, reason });
    return publicRow(db, id);
  });
}

export function processRefund(refundId: string, actor: SessionUser): void {
  transaction((db) => {
    const refund = db.prepare("SELECT * FROM refunds WHERE id = ?").get(refundId) as unknown as PublicReservation["refunds"][number] | undefined;
    if (!refund) throw new Error("Refund not found.");
    db.prepare("UPDATE refunds SET status = 'processed' WHERE id = ?").run(refundId);
    db.prepare("UPDATE payments SET status = 'refunded' WHERE id = ?").run(refund.payment_id);
    db.prepare("UPDATE reservations SET payment_status = 'refunded', updated_at = ? WHERE id = ?").run(nowBusiness().toISOString(), refund.reservation_id);
    logActivity("refund.processed", "refunds", actor, refund.reservation_id, { amount: refund.amount });
  });
}

export function addInternalNote(id: string, note: string, actor: SessionUser): void {
  transaction((db) => {
    const current = db.prepare("SELECT internal_notes FROM reservations WHERE id = ?").get(id) as { internal_notes: string | null };
    const merged = [current.internal_notes, `${actor.name}: ${note.trim()}`].filter(Boolean).join(" | ");
    db.prepare("UPDATE reservations SET internal_notes = ?, updated_at = ? WHERE id = ?").run(merged, nowBusiness().toISOString(), id);
    logActivity("reservation.note", "reservations", actor, id, { note });
  });
}

/** Time-based jobs: safe to call on every dashboard/API request and from a cron endpoint. */
export function runSchedulerTick(): { expired: number; noShows: number; reminders: number } {
  return transaction((db) => {
    const settings = getSettings(db);
    const now = nowBusiness();
    const today = businessDate(now);
    const nowMin = toEpochMinutes(today, businessTime(now));
    let expired = 0;
    let noShows = 0;
    let reminders = 0;

    // 1. Expire abandoned payment holds.
    const holdCutoff = new Date(now.getTime() - PAYMENT_HOLD_MINUTES * 60_000).toISOString();
    const abandoned = db.prepare(
      "SELECT id, booking_ref FROM reservations WHERE status = 'pending_payment' AND created_at < ?",
    ).all(holdCutoff) as { id: string; booking_ref: string }[];
    for (const row of abandoned) {
      db.prepare("UPDATE reservations SET status = 'cancelled', updated_at = ? WHERE id = ?").run(now.toISOString(), row.id);
      db.prepare("UPDATE payments SET status = 'rejected' WHERE reservation_id = ? AND status = 'pending'").run(row.id);
      logActivity("reservation.expired", "reservations", "system", row.id, { ref: row.booking_ref });
      expired += 1;
    }

    // 2. Automatic no-show release after the arrival grace period.
    const active = db.prepare(
      `SELECT id, booking_ref, date, arrival_time FROM reservations
       WHERE status = 'confirmed' AND date BETWEEN ? AND ?`,
    ).all(addDays(today, -1), addDays(today, 1)) as unknown as Array<{ id: string; booking_ref: string; date: string; arrival_time: string }>;
    for (const row of active) {
      const deadline = toEpochMinutes(row.date, row.arrival_time) + settings.gracePeriodMinutes;
      if (nowMin > deadline) {
        db.prepare("UPDATE reservations SET status = 'no_show', updated_at = ? WHERE id = ?").run(now.toISOString(), row.id);
        logActivity("reservation.no_show", "reservations", "system", row.id, { ref: row.booking_ref });
        noShows += 1;
      }
    }

    // 3. Schedule 20-minute pre-exit reminders (idempotent).
    const soon = db.prepare(
      `SELECT id, date, arrival_time, duration_min, customer_mobile, booking_ref FROM reservations
       WHERE status IN ('arrived','occupied','confirmed') AND date BETWEEN ? AND ?`,
    ).all(addDays(today, -1), addDays(today, 1)) as unknown as Array<{
      id: string; date: string; arrival_time: string; duration_min: number; customer_mobile: string; booking_ref: string;
    }>;
    for (const row of soon) {
      const exit = addMinutes(row.date, row.arrival_time, row.duration_min);
      const exitMin = toEpochMinutes(exit.date, exit.time);
      const delta = exitMin - nowMin;
      if (delta > 0 && delta <= settings.reminderMinutesBeforeExit) {
        const existing = db.prepare(
          "SELECT 1 FROM whatsapp_notifications WHERE reservation_id = ? AND template = 'exit_reminder'",
        ).get(row.id);
        if (!existing) {
          db.prepare(
            `INSERT INTO whatsapp_notifications (id,reservation_id,template,recipient,status,scheduled_for,sent_at,error,payload,created_at)
             VALUES (?,?,?,?,?,?,?,?,?,?)`,
          ).run(
            newId("ntf_"), row.id, "exit_reminder", row.customer_mobile, "scheduled",
            new Date((exitMin - settings.reminderMinutesBeforeExit) * 60_000 - 330 * 60_000).toISOString(),
            null, null,
            JSON.stringify({ ref: row.booking_ref, date: row.date, exit: exit.time }), now.toISOString(),
          );
          reminders += 1;
        }
      }
    }
    return { expired, noShows, reminders };
  });
}

export function getTablesWithStatus(date: string, arrivalTime: string, durationMin: number) {
  runSchedulerTick();
  return checkAvailability({ date, arrivalTime, durationMin }, getDb());
}

export function getDashboardStats() {
  runSchedulerTick();
  const db = getDb();
  const today = businessDate();
  const tomorrow = addDays(today, 1);
  const scalar = (sql: string, ...params: (string | number)[]) => (db.prepare(sql).get(...params) as unknown as { n: number }).n;
  return {
    todayBookings: scalar("SELECT COUNT(*) n FROM reservations WHERE date = ? AND status NOT IN ('cancelled','no_show')", today),
    tomorrowBookings: scalar("SELECT COUNT(*) n FROM reservations WHERE date = ? AND status NOT IN ('cancelled','no_show')", tomorrow),
    upcoming: scalar("SELECT COUNT(*) n FROM reservations WHERE date >= ? AND status IN ('confirmed','pending_payment')", today),
    pendingPayments: scalar("SELECT COUNT(*) n FROM payments WHERE status = 'pending'"),
    activeTables: getActiveTables(db).length,
    occupiedNow: scalar("SELECT COUNT(DISTINCT table_id) n FROM reservations WHERE date = ? AND status IN ('arrived','occupied')", today),
    todaysRevenue: (db.prepare("SELECT COALESCE(SUM(amount),0) n FROM payments WHERE status = 'verified' AND substr(created_at,1,10) = ?").get(today) as { n: number }).n,
    refundsPending: scalar("SELECT COUNT(*) n FROM refunds WHERE status = 'pending'"),
  };
}

export function listNotifications(): PublicReservation["notifications"] {
  return getDb().prepare("SELECT * FROM whatsapp_notifications ORDER BY created_at DESC LIMIT 200").all() as unknown as PublicReservation["notifications"];
}

export function scheduleManualReminder(id: string, actor: SessionUser): void {
  const reservation = getReservation(id);
  if (!reservation) throw new Error("Reservation not found.");
  getDb().prepare(
    `INSERT INTO whatsapp_notifications (id,reservation_id,template,recipient,status,scheduled_for,sent_at,error,payload,created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    newId("ntf_"), id, "manual_exit_reminder", reservation.customer_mobile, "scheduled",
    nowBusiness().toISOString(), null, null, JSON.stringify({ ref: reservation.booking_ref, requestedBy: actor.name }),
    nowBusiness().toISOString(),
  );
  logActivity("notification.manual", "notifications", actor, id, { ref: reservation.booking_ref });
}
