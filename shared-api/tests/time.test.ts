import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  addMinutes,
  businessDate,
  isValidDateString,
  isValidTimeString,
  minutesToTime,
  timeToMinutes,
  toEpochMinutes,
} from "../src/lib/time";

test("date and time validation", () => {
  assert.equal(isValidDateString("2026-11-30"), true);
  assert.equal(isValidDateString("2026-02-30"), false);
  assert.equal(isValidTimeString("23:45"), true);
  assert.equal(isValidTimeString("24:00"), false);
});

test("addMinutes crosses midnight correctly", () => {
  const result = addMinutes("2026-11-30", "22:30", 120);
  assert.equal(result.date, "2026-12-01");
  assert.equal(result.time, "00:30");
});

test("epoch minutes order reservations chronologically", () => {
  const earlier = toEpochMinutes("2026-11-30", "23:30");
  const later = toEpochMinutes("2026-12-01", "00:30");
  assert.equal(later - earlier, 60);
});

test("day and minute helpers", () => {
  assert.equal(addDays("2026-11-30", 7), "2026-12-07");
  assert.equal(timeToMinutes("19:30"), 1170);
  assert.equal(minutesToTime(1170), "19:30");
  assert.match(businessDate(), /^\d{4}-\d{2}-\d{2}$/);
});
