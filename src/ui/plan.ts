import {
  CATEGORIES,
  categoryById,
  LEGAL,
  SHIPPING,
  type GaBenefit,
  type ShippingMode,
} from "../data";
import {
  addDaysIso,
  benefitActiveAt,
  courierEligible,
  landedCost,
  maxUnitsForCapital,
} from "../engine";
import { effectiveShippingMode, type FormState } from "./form";

/** Today in La Paz (YYYY-MM-DD), used for the arrival date of the cargo. */
export const TODAY_ISO = new Date().toISOString().slice(0, 10);

/**
 * Everything that follows from the order size and the category before the
 * Monte Carlo runs: shipping mode, arrival date, 2026 GA benefit and courier
 * rule. Pure helpers on top of the engine — no numbers are invented here.
 */
export interface Plan {
  mode: ShippingMode;
  transitDays: number;
  arrivalIso: string;
  benefit?: GaBenefit;
  benefitActive: boolean;
  /**
   * Rate passed to the main simulation: the 0 % benefit when the cargo
   * arrives on time, otherwise the category rate under DS 5646 ("si vence").
   */
  gaRate: number;
  /** Nominal category rate, before the DS 5646 cut and without the benefit. */
  nominalGaRate: number;
  feesPctOfFobRange: [number, number];
  feesPctOfFobMode: number;
  fobTotal: number;
  courierOk: boolean;
}

export function planFor(f: FormState, todayIso: string): Plan {
  const cat = categoryById(f.categoryId) ?? CATEGORIES[0];
  const mode = effectiveShippingMode(f);
  const spec = SHIPPING.modes[mode];
  const arrivalIso = addDaysIso(todayIso, spec.transitDays);
  const benefit = cat.gaBenefit;
  const benefitActive = benefit ? benefitActiveAt(benefit.validUntil, arrivalIso) : false;
  const nominalGaRate = f.gaRatePct / 100;
  // Honest headline: the main simulation uses the 0 % benefit only if the
  // cargo arrives on or before validUntil. When it expires first, the main
  // case is the category rate under DS 5646 and the renewal is the alternative.
  const gaRate = benefit && benefitActive ? benefit.gaRate : nominalGaRate;
  const fobTotal = f.units * f.fobMode;
  return {
    mode,
    transitDays: spec.transitDays,
    arrivalIso,
    benefit,
    benefitActive,
    gaRate,
    nominalGaRate,
    feesPctOfFobRange: spec.feesPctOfFobRange,
    feesPctOfFobMode: spec.feesPctOfFobMode,
    fobTotal,
    courierOk: courierEligible(fobTotal, f.weightKg, {
      maxFobUsd: LEGAL.courier.maxFobUsdPerShipment,
      maxKg: LEGAL.courier.maxKg,
    }),
  };
}

/**
 * Max whole units affordable with the user's capital, using the engine's
 * landed cost per unit. Freight is per shipment, so the per-unit cost falls
 * as qty rises: iterate to a fixed point.
 */
export function affordableUnits(f: FormState, plan: Plan): number {
  if (f.capitalUsd <= 0 || f.fobMode <= 0) return 0;
  let qty = Math.max(1, Math.floor(f.capitalUsd / f.fobMode));
  for (let i = 0; i < 12; i++) {
    const lc = landedCost({
      fobUnitUsd: f.fobMode,
      qty,
      freightUsd: f.freightMode,
      gaRate: plan.gaRate,
      feesPctOfFob: plan.feesPctOfFobMode,
      internalTransportUsd: f.internalTransportUsd,
    });
    const next = maxUnitsForCapital(f.capitalUsd, lc.landedUsd / qty);
    if (next === qty) break;
    qty = Math.max(1, next);
    if (next === 0) return 0;
  }
  return qty;
}

/** Supplier MOQ written in the pasted listing, if any ("MOQ 500", "mínimo 200 unidades"). */
export function parseMoq(text: string): number {
  const m = text.match(/(?:moq|m[ií]nimo|minimum|min\.?)\s*[:=]?\s*(\d[\d.,]*)/i);
  if (!m) return 0;
  const n = Number(m[1].replace(/[.,]/g, ""));
  return Number.isFinite(n) ? Math.floor(n) : 0;
}
