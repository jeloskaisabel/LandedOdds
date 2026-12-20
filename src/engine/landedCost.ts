import {
  DEFAULT_INSURANCE_PCT_OF_FOB,
  GA_BASE_FREIGHT_SHARE,
  GA_BASE_INSURANCE_SHARE,
  GA_CUT_POINTS,
  IVA_RATE,
} from "../data/index.js";
import type { LandedCostBreakdown, LandedCostInputs } from "./types.js";

export const DEFAULT_FEES_PCT_OF_FOB = 0.05;

/**
 * Deterministic landed cost (SPEC.md + DS 5646, 2026 general regime):
 *   fobUsd      = fobUnitUsd * qty
 *   insurance   = 2% of FOB (or explicit)
 *   cifUsd      = fob + freight + insurance
 *   effectiveGa = max(0, gaRate − 5 pp)                     (DS 5646, until 2027-12-31)
 *   gaBase      = fob + 10% of freight + 10% of insurance   (DS 5646; GA base only)
 *   gaUsd       = gaBase * effectiveGa                      (0% benefits pass gaRate = 0)
 *   ivaUsd      = (cifUsd + gaUsd) * ivaRate                (14.94%, assumption, configurable)
 *   feesUsd     = feesPctOfFob * FOB + internalTransportUsd
 *   landedUsd   = cif + ga + iva + fees
 * applyGeneralRegime: false restores the plain SPEC formula (GA on CIF, no cut).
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
    applyGeneralRegime = true,
    gaCutPoints = GA_CUT_POINTS,
    gaBaseFreightShare = GA_BASE_FREIGHT_SHARE,
    gaBaseInsuranceShare = GA_BASE_INSURANCE_SHARE,
  } = inputs;

  const fobUsd = fobUnitUsd * qty;
  const insuranceUsd =
    inputs.insuranceUsd !== undefined ? inputs.insuranceUsd : fobUsd * insurancePctOfFob;
  const cifUsd = fobUsd + freightUsd + insuranceUsd;
  const effectiveGaRate = applyGeneralRegime ? Math.max(0, gaRate - gaCutPoints) : gaRate;
  const gaBaseUsd = applyGeneralRegime
    ? fobUsd + freightUsd * gaBaseFreightShare + insuranceUsd * gaBaseInsuranceShare
    : cifUsd;
  const gaUsd = gaBaseUsd * effectiveGaRate;
  const ivaUsd = (cifUsd + gaUsd) * ivaRate;
  const feesUsd =
    inputs.feesUsd !== undefined ? inputs.feesUsd : fobUsd * feesPctOfFob + internalTransportUsd;
  const landedUsd = cifUsd + gaUsd + ivaUsd + feesUsd;

  return { fobUsd, insuranceUsd, cifUsd, gaBaseUsd, effectiveGaRate, gaUsd, ivaUsd, feesUsd, landedUsd };
}
