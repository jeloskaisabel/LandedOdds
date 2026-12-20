/** Triangular distribution (min <= mode <= max). */
export type Tri = { min: number; mode: number; max: number };

/** A deterministic value or a triangular range. */
export type Range = number | Tri;

export interface LandedCostInputs {
  fobUnitUsd: number;
  qty: number;
  freightUsd: number;
  /** Explicit insurance in USD. Overrides insurancePctOfFob when given. */
  insuranceUsd?: number;
  /** Default 0.02 (data/categories.json). */
  insurancePctOfFob?: number;
  gaRate: number;
  /** Default 0.1494 (data/categories.json). */
  ivaRate?: number;
  /** Explicit fees in USD (incl. internal transport). Overrides feesPctOfFob. */
  feesUsd?: number;
  /** Default 0.05 of FOB (range 4–7% per SPEC). */
  feesPctOfFob?: number;
  /** Default 0. */
  internalTransportUsd?: number;
  /**
   * DS 5646 general regime (default true): GA = max(0, gaRate − gaCutPoints)
   * over a GA base of FOB + 10% of freight + 10% of insurance. Set false for
   * the plain SPEC formula (GA on CIF, no cut).
   */
  applyGeneralRegime?: boolean;
  /** Percentage points cut from the nominal GA rate (default 0.05, DS 5646). */
  gaCutPoints?: number;
  /** Share of freight in the GA base (default 0.1, DS 5646). */
  gaBaseFreightShare?: number;
  /** Share of insurance in the GA base (default 0.1, DS 5646). */
  gaBaseInsuranceShare?: number;
}

export interface LandedCostBreakdown {
  fobUsd: number;
  insuranceUsd: number;
  cifUsd: number;
  /** GA base actually used (CIF, or FOB + 10% freight + 10% insurance under DS 5646). */
  gaBaseUsd: number;
  /** GA rate actually applied after the DS 5646 cut. */
  effectiveGaRate: number;
  gaUsd: number;
  ivaUsd: number;
  feesUsd: number;
  landedUsd: number;
}

export interface SimInputs {
  /** Per-unit FOB price in USD (range optional). */
  fobUnitUsd: Range;
  qty: number;
  /** Total freight in USD. */
  freightUsd: Range;
  insurancePctOfFob?: number;
  /** Nominal duty rate for the category (0–1); DS 5646 cut applies inside landedCost. */
  gaRate: Range;
  /** See LandedCostInputs. Defaults: DS 5646 on, 5 pp cut, 10%/10% base shares. */
  applyGeneralRegime?: boolean;
  gaCutPoints?: number;
  gaBaseFreightShare?: number;
  gaBaseInsuranceShare?: number;
  ivaRate?: number;
  feesPctOfFob?: Range;
  /** Inland leg to La Paz; a triangular range models route delay risk. */
  internalTransportUsd?: Range;
  /** Bs/USD today (used for the naive margin). */
  fxToday: number;
  /** Bs/USD when paying for the import. */
  fxPay: Range;
  /**
   * Bs/USD when selling (45–60 days later by sea, 7–15 by air).
   * Accepted and validated, but SPEC's core formulas do not use it yet (see Límites).
   */
  fxSell?: Range;
  /** Most likely local sale price per unit in Bs for the naive margin. Defaults to salePriceBs mode. */
  salePriceLikelyBs?: number;
  /** Local sale price per unit in Bs. */
  salePriceBs: Range;
  unitsPerMonth: Range;
  /** 0–1; lowers the effective sale price: effective = price * (1 - pressure). */
  contrabandPressure?: Range;
  /** Margin the user wants to reach (0.3 = 30%). Default 0. */
  targetMarginPct?: number;
}

export interface SimOptions {
  n?: number;
  seed?: number;
}

export interface Driver {
  factor: FactorName;
  spearman: number;
}

export type FactorName =
  | "salePriceBs"
  | "unitsPerMonth"
  | "fxPay"
  | "freightUsd"
  | "fobUnitUsd"
  | "gaRate"
  | "feesPctOfFob"
  | "contrabandPressure";

export interface Percentiles {
  p10: number;
  p50: number;
  p90: number;
}

/** null means the investment is never recovered in that percentile (JSON-safe). */
export interface PaybackPercentiles {
  p10: number | null;
  p50: number | null;
  p90: number | null;
}

export interface HistogramBin {
  x0: number;
  x1: number;
  count: number;
}

export interface SimOutputs {
  naiveMarginPct: number;
  realMargin: Percentiles;
  probLoss: number;
  probTarget: number;
  paybackMonths: PaybackPercentiles;
  /** Share of scenarios that never pay back (stock sells out or no sales). */
  paybackNeverPct: number;
  /** Distribution of the real margin over the scenarios (30 bins). */
  marginHistogram: HistogramBin[];
  /** Top 3 factors by |Spearman rank correlation| with profit. */
  drivers: Driver[];
  n: number;
  seed: number;
}
