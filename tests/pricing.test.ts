import test from "node:test";
import assert from "node:assert/strict";
import { calculatePrice, DEFAULT_PRICING } from "../src/lib/pricing";

test("default ZISTEA price points", () => {
  assert.equal(calculatePrice(90).total, 300);
  assert.equal(calculatePrice(120).total, 450);
  assert.equal(calculatePrice(150).total, 600);
  assert.equal(calculatePrice(180).total, 750);
});

test("ceiling rule for partial blocks", () => {
  const result = calculatePrice(100);
  assert.equal(result.extraMinutes, 10);
  assert.equal(result.extraBlocks, 1);
  assert.equal(result.total, 450);
  const exact = calculatePrice(121);
  assert.equal(exact.extraBlocks, 2);
  assert.equal(exact.total, 600);
});

test("configurable engine uses supplied values", () => {
  const config = { baseDuration: 60, basePrice: 500, incrementMinutes: 20, incrementPrice: 100, currency: "INR" };
  assert.equal(calculatePrice(60, config).total, 500);
  assert.equal(calculatePrice(81, config).total, 700);
  assert.equal(calculatePrice(DEFAULT_PRICING.baseDuration).total, 300);
});

test("invalid durations are rejected", () => {
  assert.throws(() => calculatePrice(0));
  assert.throws(() => calculatePrice(-30));
  assert.throws(() => calculatePrice(Number.NaN));
});
