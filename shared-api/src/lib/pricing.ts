/**
 * Reusable, configurable pricing engine.
 *
 * Rules (defaults from the ZISTEA brief):
 *   duration <= baseDuration            -> basePrice
 *   extraBlocks = ceil((d - base)/step)  -> basePrice + extraBlocks * stepPrice
 */

import type { Settings } from "./types";

export interface PricingConfig {
  baseDuration: number;
  basePrice: number;
  incrementMinutes: number;
  incrementPrice: number;
  currency: string;
}

export interface PriceBreakdown {
  durationMin: number;
  baseDuration: number;
  basePrice: number;
  extraMinutes: number;
  extraBlocks: number;
  incrementMinutes: number;
  incrementPrice: number;
  extraAmount: number;
  total: number;
  currency: string;
  label: string;
}

export const DEFAULT_PRICING: PricingConfig = {
  baseDuration: 90,
  basePrice: 300,
  incrementMinutes: 30,
  incrementPrice: 150,
  currency: "INR",
};

export function configFromSettings(settings: Settings): PricingConfig {
  return {
    baseDuration: settings.baseDuration,
    basePrice: settings.basePrice,
    incrementMinutes: settings.incrementMinutes,
    incrementPrice: settings.incrementPrice,
    currency: settings.currency,
  };
}

export function calculatePrice(durationMin: number, config: PricingConfig = DEFAULT_PRICING): PriceBreakdown {
  if (!Number.isFinite(durationMin) || durationMin <= 0) {
    throw new Error("Duration must be a positive number of minutes.");
  }
  if (config.baseDuration <= 0 || config.incrementMinutes <= 0) {
    throw new Error("Invalid pricing configuration.");
  }

  const extraMinutes = Math.max(0, durationMin - config.baseDuration);
  const extraBlocks = extraMinutes === 0 ? 0 : Math.ceil(extraMinutes / config.incrementMinutes);
  const extraAmount = extraBlocks * config.incrementPrice;
  const total = config.basePrice + extraAmount;

  return {
    durationMin,
    baseDuration: config.baseDuration,
    basePrice: config.basePrice,
    extraMinutes,
    extraBlocks,
    incrementMinutes: config.incrementMinutes,
    incrementPrice: config.incrementPrice,
    extraAmount,
    total,
    currency: config.currency,
    label: `${durationMin} minute reservation`,
  };
}

/** Preset durations exposed in the booking wizard. */
export function durationPresets(settings?: Pick<Settings, "baseDuration" | "incrementMinutes">): number[] {
  const base = settings?.baseDuration ?? 90;
  const step = settings?.incrementMinutes ?? 30;
  return [base, base + step, base + step * 2, base + step * 3];
}
