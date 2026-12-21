import type { ShippingMode } from "../data/index.js";

/** Nominal GA rate after the DS 5646 cut: max(0, rate − cutPoints). */
export function generalRegimeGaRate(nominalRate: number, cutPoints = 0.05): number {
  return Math.max(0, nominalRate - cutPoints);
}

/** "YYYY-MM-DD" plus whole days, in UTC, returned as "YYYY-MM-DD". */
export function addDaysIso(startIso: string, days: number): string {
  const [y, m, d] = startIso.split("-").map(Number);
  const t = Date.UTC(y, (m ?? 1) - 1, d ?? 1) + Math.round(days) * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

/**
 * A temporary 0% GA benefit (DS 5518 / DS 5516) applies only if the cargo
 * arrives on or before validUntil ("YYYY-MM-DD").
 */
export function benefitActiveAt(validUntil: string, arrivalIso: string): boolean {
  return arrivalIso <= validUntil;
}

/** Whole units affordable with a capital in USD at a landed cost per unit (USD). */
export function maxUnitsForCapital(capitalUsd: number, landedUsdPerUnit: number): number {
  if (!Number.isFinite(capitalUsd) || !Number.isFinite(landedUsdPerUnit)) return 0;
  if (capitalUsd <= 0 || landedUsdPerUnit <= 0) return 0;
  return Math.floor(capitalUsd / landedUsdPerUnit + 1e-9);
}

export type VerdictTone = "ok" | "risky" | "no";

/**
 * Verdict words must match the numbers:
 * ≤ 4 of 10 win → "no" (Así no te conviene);
 * ≥ 8 of 10 win AND typical real margin ≥ 15 % → "ok" (Te conviene);
 * everything else (5–7 of 10, or margin < 15 %) → "risky" (Es arriesgado).
 */
export function verdictTone(winsOfTen: number, realMarginP50: number): VerdictTone {
  if (winsOfTen <= 4) return "no";
  if (winsOfTen >= 8 && realMarginP50 >= 0.15) return "ok";
  return "risky";
}

/** Courier rule: FOB ≤ maxFobUsd AND total weight ≤ maxKg → express courier, no despachante. */
export function courierEligible(
  fobUsd: number,
  weightKg: number,
  limits: { maxFobUsd: number; maxKg: number },
): boolean {
  return fobUsd <= limits.maxFobUsd && weightKg <= limits.maxKg;
}

/**
 * Shipping mode from order size (assumption, editable):
 * FOB ≤ courierMaxUsd → courier; below containerFromUsd → consolidated sea; above → container.
 */
export function shippingModeForFob(
  fobUsd: number,
  thresholds: { courierMaxUsd: number; containerFromUsd: number },
): ShippingMode {
  if (fobUsd <= thresholds.courierMaxUsd) return "courier";
  if (fobUsd >= thresholds.containerFromUsd) return "container";
  return "consolidated";
}
