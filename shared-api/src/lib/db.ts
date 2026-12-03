/**
 * Server-only persistence layer.
 *
 * Uses Node's built-in `node:sqlite` (real SQLite, no native install step).
 * Writes are serialized with BEGIN IMMEDIATE transactions so overlapping
 * bookings cannot be created even if multiple server workers race.
 *
 * NOTE: Never import this module from a Client Component.
 */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { Settings } from "./types";
import { addDays, addMinutes, businessDate, nowBusiness } from "./time";
import { seedZisteaMenu } from "./menu-seed";

const defaultDbPath = process.env.VERCEL
  ? "/tmp/zistea.db"
  : path.join(process.cwd(), "data", "zistea.db");
const DB_PATH = process.env.ZISTEA_DB_PATH ?? defaultDbPath;
const DB_DIR = path.dirname(DB_PATH);

export const DEFAULT_SETTINGS: Settings = {
  businessName: "ZISTEA",
  tagline: "Taste Beyond Time",
  whatsapp: "+91 8299587094",
  upiId: "8923145213@paytm",
  openingTime: "11:00",
  closingTime: "23:00",
  activeTables: 5,
  advanceBookingDays: 7,
  onlineCutoffMinutes: 60,
  baseDuration: 90,
  basePrice: 300,
  incrementMinutes: 30,
  incrementPrice: 150,
  gracePeriodMinutes: 30,
  reminderMinutesBeforeExit: 20,
  cancellationRefundHours: 24,
  currency: "INR",
  demoMode: true,
};

let singleton: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (singleton) return singleton;
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  createSchema(db);
  seed(db);
  singleton = db;
  return db;
}

export function transaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function createSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      upi_id TEXT NOT NULL,
      opening_time TEXT NOT NULL,
      closing_time TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tables (
      id TEXT PRIMARY KEY,
      branch_id TEXT NOT NULL REFERENCES branches(id),
      label TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      UNIQUE(branch_id, label)
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_customers_mobile ON customers(mobile);

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      booking_ref TEXT NOT NULL UNIQUE,
      branch_id TEXT NOT NULL REFERENCES branches(id),
      table_id TEXT NOT NULL REFERENCES tables(id),
      customer_id TEXT NOT NULL REFERENCES customers(id),
      customer_name TEXT NOT NULL,
      customer_mobile TEXT NOT NULL,
      date TEXT NOT NULL,
      arrival_time TEXT NOT NULL,
      duration_min INTEGER NOT NULL,
      exit_time TEXT NOT NULL,
      advance_amount INTEGER NOT NULL,
      status TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      occasion TEXT,
      special_request TEXT,
      internal_notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_res_date ON reservations(date);
    CREATE INDEX IF NOT EXISTS idx_res_table_slot ON reservations(table_id, date, arrival_time, exit_time);
    CREATE INDEX IF NOT EXISTS idx_res_lookup ON reservations(booking_ref, customer_mobile);
    CREATE INDEX IF NOT EXISTS idx_res_status ON reservations(status);

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      reservation_id TEXT NOT NULL REFERENCES reservations(id),
      amount INTEGER NOT NULL,
      method TEXT NOT NULL,
      utr TEXT,
      reference TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      screenshot_note TEXT,
      created_at TEXT NOT NULL,
      verified_at TEXT,
      verified_by TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_pay_res ON payments(reservation_id);

    CREATE TABLE IF NOT EXISTS refunds (
      id TEXT PRIMARY KEY,
      payment_id TEXT NOT NULL REFERENCES payments(id),
      reservation_id TEXT NOT NULL REFERENCES reservations(id),
      amount INTEGER NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_attempts (
      key TEXT PRIMARY KEY,
      failures INTEGER NOT NULL DEFAULT 0,
      locked_until INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS whatsapp_notifications (
      id TEXT PRIMARY KEY,
      reservation_id TEXT REFERENCES reservations(id),
      template TEXT NOT NULL,
      recipient TEXT NOT NULL,
      status TEXT NOT NULL,
      scheduled_for TEXT NOT NULL,
      sent_at TEXT,
      error TEXT,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      actor_role TEXT,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES menu_categories(id),
      name TEXT NOT NULL,
      price REAL NOT NULL,
      description TEXT,
      image_url TEXT,
      is_veg INTEGER NOT NULL DEFAULT 1,
      is_available INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_coupons (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      discount_percent REAL NOT NULL,
      max_discount REAL NOT NULL DEFAULT 100,
      min_order REAL NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cafe_orders (
      id TEXT PRIMARY KEY,
      order_ref TEXT NOT NULL UNIQUE,
      table_id TEXT NOT NULL,
      table_label TEXT NOT NULL,
      customer_name TEXT,
      customer_mobile TEXT,
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      coupon_code TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      billing_ref TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

export function getSettings(db = getDb()): Settings {
  const rows = db.prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const raw: Record<string, unknown> = {};
  for (const row of rows) {
    try {
      raw[row.key] = JSON.parse(row.value);
    } catch {
      raw[row.key] = row.value;
    }
  }
  return { ...DEFAULT_SETTINGS, ...raw } as Settings;
}

export function saveSettings(patch: Partial<Settings>, db = getDb()): Settings {
  const statement = db.prepare(
    "INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  );
  for (const [key, value] of Object.entries(patch)) {
    statement.run(key, JSON.stringify(value));
  }
  return getSettings(db);
}

export function newId(prefix = ""): string {
  return `${prefix}${crypto.randomBytes(12).toString("hex")}`;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function seed(db: DatabaseSync): void {
  const branchCount = (db.prepare("SELECT COUNT(*) AS n FROM branches").get() as { n: number }).n;
  if (branchCount === 0) {
    db.prepare(
      `INSERT INTO branches (id,name,address,city,state,pincode,phone,whatsapp,upi_id,opening_time,closing_time,is_active)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`,
    ).run(
      "zistea-kakadev",
      "ZISTEA",
      "Kakadev, Kanpur",
      "Kanpur",
      "Uttar Pradesh",
      "208002",
      "+91 8299587094",
      "+91 8299587094",
      "8923145213@paytm",
      "11:00",
      "23:00",
    );
    for (let i = 1; i <= 5; i += 1) {
      db.prepare(
        "INSERT INTO tables (id, branch_id, label, sort_order, is_active) VALUES (?,?,?,?,1)",
      ).run(`table-${i}`, "zistea-kakadev", `Table ${i}`, i);
    }
  }

  const ownerEmail = process.env.ZISTEA_OWNER_EMAIL ?? "owner@zistea.in";
  const ownerPassword = process.env.ZISTEA_OWNER_PASSWORD ?? "Zistea@2026";
  const staffEmail = process.env.ZISTEA_STAFF_EMAIL ?? "staff@zistea.in";
  const staffPassword = process.env.ZISTEA_STAFF_PASSWORD ?? "Staff@2026";

  const adminCount = (db.prepare("SELECT COUNT(*) AS n FROM admins").get() as { n: number }).n;
  if (adminCount === 0) {
    const created = nowBusiness().toISOString();
    db.prepare(
      "INSERT INTO admins (id,name,email,password_hash,role,is_active,created_at) VALUES (?,?,?,?,?,1,?)",
    ).run(newId("adm_"), "ZISTEA Owner", ownerEmail, hashPassword(ownerPassword), "owner", created);
    db.prepare(
      "INSERT INTO admins (id,name,email,password_hash,role,is_active,created_at) VALUES (?,?,?,?,?,1,?)",
    ).run(newId("adm_"), "ZISTEA Staff", staffEmail, hashPassword(staffPassword), "staff", created);
  } else {
    // Keep seeded credentials in sync with the environment on every cold start.
    db.prepare("UPDATE admins SET email = ?, password_hash = ? WHERE role = 'owner'")
      .run(ownerEmail, hashPassword(ownerPassword));
    db.prepare("UPDATE admins SET email = ?, password_hash = ? WHERE role = 'staff'")
      .run(staffEmail, hashPassword(staffPassword));
  }

  const settingCount = (db.prepare("SELECT COUNT(*) AS n FROM settings").get() as { n: number }).n;
  if (settingCount === 0) {
    saveSettings(DEFAULT_SETTINGS, db);
  }

  // Safe demo reservations so dashboards are not empty on first run.
  const resCount = (db.prepare("SELECT COUNT(*) AS n FROM reservations").get() as { n: number }).n;
  if (resCount === 0 && process.env.ZISTEA_DEMO_DATA !== "false") {
    seedDemoReservations(db);
  }

  seedZisteaMenu(db);
}

function seedDemoReservations(db: DatabaseSync): void {
  const settings = getSettings(db);
  const now = nowBusiness();
  const today = businessDate(now);
  const samples: Array<{ offset: number; time: string; table: number; name: string; status: string; duration: number }> = [
    { offset: 0, time: "13:00", table: 1, name: "Aarav Sharma", status: "completed", duration: 90 },
    { offset: 0, time: "18:30", table: 2, name: "Meera Iyer", status: "confirmed", duration: 120 },
    { offset: 0, time: "20:00", table: 3, name: "Rohan Gupta", status: "confirmed", duration: 90 },
    { offset: 1, time: "12:30", table: 1, name: "Priya Nair", status: "confirmed", duration: 90 },
    { offset: 1, time: "19:00", table: 4, name: "Kabir Malhotra", status: "confirmed", duration: 150 },
    { offset: 2, time: "20:30", table: 5, name: "Sanya Verma", status: "confirmed", duration: 120 },
  ];
  for (const [index, sample] of samples.entries()) {
    const date = addDays(today, sample.offset);
    const exit = addMinutes(date, sample.time, sample.duration).time;
    const price = sample.duration <= settings.baseDuration
      ? settings.basePrice
      : settings.basePrice + Math.ceil((sample.duration - settings.baseDuration) / settings.incrementMinutes) * settings.incrementPrice;
    const id = newId("res_");
    const cust = newId("cus_");
    const created = nowBusiness().toISOString();
    db.prepare("INSERT INTO customers (id,name,mobile,created_at) VALUES (?,?,?,?)").run(
      cust, sample.name, `987650000${index}`, created,
    );
    db.prepare(
      `INSERT INTO reservations
        (id,booking_ref,branch_id,table_id,customer_id,customer_name,customer_mobile,date,arrival_time,duration_min,exit_time,advance_amount,status,payment_status,occasion,special_request,internal_notes,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id, `ZST-${String(1001 + index)}`, "zistea-kakadev", `table-${sample.table}`, cust,
      sample.name, `987650000${index}`, date, sample.time, sample.duration, exit, price,
      sample.status, "verified", null, null, "Demo reservation", created, created,
    );
    db.prepare(
      `INSERT INTO payments (id,reservation_id,amount,method,utr,reference,status,screenshot_note,created_at,verified_at,verified_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      newId("pay_"), id, price, "upi", `DEMOUTR${1000 + index}`, null, "verified", null, created, created, "demo",
    );
    db.prepare(
      `INSERT INTO whatsapp_notifications (id,reservation_id,template,recipient,status,scheduled_for,sent_at,error,payload,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      newId("ntf_"), id, "booking_confirmation", `987650000${index}`, "scheduled", created, null, null,
      JSON.stringify({ demo: true }), created,
    );
  }
}
