/**
 * Password-attempt throttling for the admin/staff login.
 *
 * Two incorrect passwords lock the caller out for one minute. State is kept in
 * SQLite (not process memory) so restarts and multiple instances share it.
 */
import type { DatabaseSync } from "node:sqlite";

export const MAX_FAILED_ATTEMPTS = 2;
export const LOCK_SECONDS = 60;
const LOCK_MS = LOCK_SECONDS * 1000;

export function ensureAuthAttemptsTable(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_attempts (
      key TEXT PRIMARY KEY,
      failures INTEGER NOT NULL DEFAULT 0,
      locked_until INTEGER NOT NULL DEFAULT 0
    )
  `);
}

export type GateState = {
  locked: boolean;
  failures: number;
  lockedUntil: number;
  remainingSeconds: number;
};

/** Identifies the caller only from trusted proxy headers when enabled. */
export function clientKey(request: Request): string {
  if (process.env.VERCEL === "1" || process.env.ZISTEA_TRUST_PROXY === "1") {
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;
    const forwarded = request.headers.get("x-forwarded-for");
    const first = forwarded?.split(",")[0]?.trim();
    if (first) return first;
  }
  return "local";
}

export function authGate(db: DatabaseSync, key: string, now = Date.now()): GateState {
  const row = db
    .prepare("SELECT failures, locked_until FROM auth_attempts WHERE key = ?")
    .get(key) as { failures: number; locked_until: number } | undefined;
  if (!row) return { locked: false, failures: 0, lockedUntil: 0, remainingSeconds: 0 };
  if (row.locked_until > now) {
    return {
      locked: true,
      failures: row.failures,
      lockedUntil: row.locked_until,
      remainingSeconds: Math.max(1, Math.ceil((row.locked_until - now) / 1000)),
    };
  }
  if (row.locked_until > 0) {
    // An expired lock is a fresh start.
    db.prepare("DELETE FROM auth_attempts WHERE key = ?").run(key);
    return { locked: false, failures: 0, lockedUntil: 0, remainingSeconds: 0 };
  }
  return { locked: false, failures: row.failures, lockedUntil: 0, remainingSeconds: 0 };
}

export function recordFailure(db: DatabaseSync, key: string, now = Date.now()): GateState {
  const state = authGate(db, key, now);
  if (state.locked) return state;
  const failures = state.failures + 1;
  const lockedUntil = failures >= MAX_FAILED_ATTEMPTS ? now + LOCK_MS : 0;
  db.prepare(
    `INSERT INTO auth_attempts (key, failures, locked_until) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET failures = excluded.failures, locked_until = excluded.locked_until`,
  ).run(key, failures, lockedUntil);
  return {
    locked: lockedUntil > now,
    failures,
    lockedUntil,
    remainingSeconds: lockedUntil > now ? LOCK_SECONDS : 0,
  };
}

export function clearFailures(db: DatabaseSync, key: string): void {
  db.prepare("DELETE FROM auth_attempts WHERE key = ?").run(key);
}
