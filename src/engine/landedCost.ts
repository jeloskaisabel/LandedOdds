import { DEFAULT_INSURANCE_PCT_OF_FOB, IVA_RATE } from "../data";
import type { LandedCostBreakdown, LandedCostInputs } from "./types";

export const DEFAULT_FEES_PCT_OF_FOB = 0.05;

/**
 * Deterministic landed cost per SPEC.md:
 *   fobUsd      = fobUnitUsd * qty
 *   insurance   = 2% of FOB (or explicit)
 *   cifUsd      = fob + freight + insurance
 *   gaUsd       = cifUsd * gaRate
 *   ivaUsd      = (cifUsd + gaUsd) * ivaRate   (default 14.94%)
 *   feesUsd     = feesPctOfFob * FOB + internalTransportUsd
 *   landedUsd   = cif + ga + iva + fees
 */
export function landedCost(inputs: LandedCostInputs): LandedCostBreakdown {
  const {
    fobUnitUsd,
    qty,
    freightUsd,
    gaRate,
    insurancePctOfFob = DEFAULT_INSURANCE_PCT_OF_FOB,
    ivaRate = IVA_RATE,
    feesPctOfFob = DEFAULT_FEES_PCT_OF_FOB,
    internalTransportUsd = 0,
  } = inputs;

  const fobUsd = fobUnitUsd * qty;
  const insuranceUsd =
    inputs.insuranceUsd !== undefined ? inputs.insuranceUsd : fobUsd * insurancePctOfFob;
  const cifUsd = fobUsd + freightUsd + insuranceUsd;
  const gaUsd = cifUsd * gaRate;
  const ivaUsd = (cifUsd + gaUsd) * ivaRate;
  const feesUsd =
    inputs.feesUsd !== undefined ? inputs.feesUsd : fobUsd * feesPctOfFob + internalTransportUsd;
  const landedUsd = cifUsd + gaUsd + ivaUsd + feesUsd;

  return { fobUsd, insuranceUsd, cifUsd, gaUsd, ivaUsd, feesUsd, landedUsd };
}
