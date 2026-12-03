import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  authGate,
  clearFailures,
  ensureAuthAttemptsTable,
  LOCK_SECONDS,
  MAX_FAILED_ATTEMPTS,
  recordFailure,
} from "../src/lib/auth-attempts";

function freshDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  ensureAuthAttemptsTable(db);
  return db;
}

const t0 = 1_700_000_000_000;

test("two incorrect passwords lock the caller for one minute", () => {
  const db = freshDb();
  assert.equal(authGate(db, "client-a", t0).locked, false);

  const first = recordFailure(db, "client-a", t0);
  assert.equal(first.locked, false);
  assert.equal(first.failures, 1);

  const second = recordFailure(db, "client-a", t0 + 1000);
  assert.equal(second.locked, true);
  assert.equal(second.failures, MAX_FAILED_ATTEMPTS);
  assert.equal(second.remainingSeconds, LOCK_SECONDS);
  assert.equal(second.lockedUntil, t0 + 1000 + LOCK_SECONDS * 1000);

  assert.equal(authGate(db, "client-a", t0 + 60_000).locked, true);
  assert.equal(authGate(db, "client-a", t0 + 60_999).locked, true);
  const expired = authGate(db, "client-a", t0 + 61_001);
  assert.equal(expired.locked, false);
  assert.equal(expired.failures, 0);
  db.close();
});

test("a lockout cannot be extended by trying again, and resets after expiry", () => {
  const db = freshDb();
  recordFailure(db, "client-b", t0);
  recordFailure(db, "client-b", t0 + 1000);
  const duringLock = recordFailure(db, "client-b", t0 + 5000);
  assert.equal(duringLock.locked, true);
  assert.equal(duringLock.remainingSeconds, 56, "counter is not extended during a lockout");

  const afterExpiry = recordFailure(db, "client-b", t0 + 61_001);
  assert.equal(afterExpiry.locked, false);
  assert.equal(afterExpiry.failures, 1, "counter restarts after the lockout expires");
  db.close();
});

test("successful sign-in clears failures, and clients are isolated", () => {
  const db = freshDb();
  recordFailure(db, "client-c", t0);
  assert.equal(authGate(db, "client-d", t0).failures, 0);

  clearFailures(db, "client-c");
  assert.equal(authGate(db, "client-c", t0).locked, false);
  assert.equal(authGate(db, "client-c", t0).failures, 0);
  db.close();
});
