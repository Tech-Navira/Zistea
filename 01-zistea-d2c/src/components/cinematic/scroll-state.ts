/** Shared, mutable scroll state used by the WebGL scene and GSAP storytelling. */
export const scrollState = {
  hero: 0,
  page: 0,
  pointerX: 0,
  pointerY: 0,
};

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isLowPowerDevice(): boolean {
  if (typeof window === "undefined") return false;
  const narrow = window.matchMedia("(max-width: 767px)").matches;
  const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number };
  const lowMemory = (nav.deviceMemory ?? 8) <= 2;
  const lowCores = (nav.hardwareConcurrency ?? 8) <= 4;
  return narrow || lowMemory || lowCores;
}
