import { DEFAULT_FEES_PCT_OF_FOB_RANGE } from "../data/index.js";
import { landedCost } from "./landedCost.js";
import { isTri, mulberry32, triangular } from "./rng.js";
import type {
  Driver,
  FactorName,
  PaybackPercentiles,
  Percentiles,
  Range,
  SimInputs,
  SimOptions,
  SimOutputs,
  HistogramBin,
  Tri,
} from "./types.js";

const DEFAULT_N = 10000;
const HISTOGRAM_BINS = 30;
const DEFAULT_SEED = 42;
/** Drivers weaker than this |rho| are treated as noise and not reported. */
export const MIN_DRIVER_RHO = 0.05;

/** Fixed order in which the PRNG is consumed, one draw per factor per scenario. */
const FACTORS: FactorName[] = [
  "salePriceBs",
  "unitsPerMonth",
  "fxPay",
  "freightUsd",
  "fobUnitUsd",
  "gaRate",
  "feesPctOfFob",
  "contrabandPressure",
];

function likely(r: Range): number {
  return isTri(r) ? r.mode : r;
}

function sample(r: Range, u: number): number {
  return isTri(r) ? triangular(r, u) : r;
}

function percentiles(values: number[]): Percentiles {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return { p10: 0, p50: 0, p90: 0 };
  const at = (p: number) => {
    const idx = p * (sorted.length - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    const a = sorted[lo];
    const b = sorted[hi];
    // Avoid Infinity - Infinity when both ends are the same infinity.
    if (a === b) return a;
    return a + (b - a) * (idx - lo);
  };
  return { p10: at(0.1), p50: at(0.5), p90: at(0.9) };
}

function histogram(values: number[]): HistogramBin[] {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (values.length === 0 || !Number.isFinite(lo) || !Number.isFinite(hi) || lo === hi) {
    return [{ x0: lo, x1: hi, count: values.length }];
  }
  const width = (hi - lo) / HISTOGRAM_BINS;
  const counts = new Array<number>(HISTOGRAM_BINS).fill(0);
  for (const v of values) {
    // Clamp into the edge bins so every scenario is counted exactly once.
    const idx = Math.min(Math.floor((v - lo) / width), HISTOGRAM_BINS - 1);
    counts[idx]++;
  }
  return counts.map((count, i) => ({ x0: lo + i * width, x1: lo + (i + 1) * width, count }));
}

function finiteOrNull(v: number): number | null {
  return Number.isFinite(v) ? v : null;
}

/** Ranks with ties averaged (1-based). */
function ranks(values: number[]): number[] {
  const idx = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const out = new Array<number>(values.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1].v === idx[i].v) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[idx[k].i] = avg;
    i = j + 1;
  }
  return out;
}

/** Spearman rank correlation; 0 when either series is constant. */
export function spearman(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 2) return 0;
  const rx = ranks(xs);
  const ry = ranks(ys);
  const mx = rx.reduce((s, v) => s + v, 0) / n;
  const my = ry.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = rx[i] - mx;
    const b = ry[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  if (dx === 0 || dy === 0) return 0;
  return num / Math.sqrt(dx * dy);
}

function defaultFeesRange(): Tri {
  const [min, max] = DEFAULT_FEES_PCT_OF_FOB_RANGE;
  return { min, mode: 0.05, max };
}

function checkRange(
  errors: string[],
  name: string,
  r: Range,
  opts: { min?: number; max?: number; gt?: number } = {},
): void {
  const values = isTri(r) ? [r.min, r.mode, r.max] : [r];
  if (values.some((v) => !Number.isFinite(v))) {
    errors.push(`${name}:finite`);
    return;
  }
  if (opts.min !== undefined && values.some((v) => v < opts.min!)) {
    errors.push(`${name}:min:${opts.min}`);
  }
  if (opts.max !== undefined && values.some((v) => v > opts.max!)) {
    errors.push(`${name}:max:${opts.max}`);
  }
  if (opts.gt !== undefined && values.some((v) => v <= opts.gt!)) {
    errors.push(`${name}:gt:${opts.gt}`);
  }
  if (isTri(r) && (r.min > r.mode || r.mode > r.max)) {
    errors.push(`${name}:order`);
  }
}

/**
 * Returns machine-readable validation error codes ("field:rule[:value]"), empty when valid.
 * The UI localizes them; simulate() throws with the same codes.
 */
export function validateInputs(inputs: SimInputs): string[] {
  const errors: string[] = [];
  if (!Number.isFinite(inputs.qty) || inputs.qty < 0) errors.push("qty:min:0");
  checkRange(errors, "fxToday", inputs.fxToday, { gt: 0 });
  checkRange(errors, "fxPay", inputs.fxPay, { gt: 0 });
  if (inputs.fxSell !== undefined) checkRange(errors, "fxSell", inputs.fxSell, { gt: 0 });
  checkRange(errors, "fobUnitUsd", inputs.fobUnitUsd, { min: 0 });
  checkRange(errors, "freightUsd", inputs.freightUsd, { min: 0 });
  checkRange(errors, "gaRate", inputs.gaRate, { min: 0, max: 1 });
  if (inputs.ivaRate !== undefined) checkRange(errors, "ivaRate", inputs.ivaRate, { min: 0, max: 1 });
  if (inputs.insurancePctOfFob !== undefined) {
    checkRange(errors, "insurancePctOfFob", inputs.insurancePctOfFob, { min: 0, max: 1 });
  }
  if (inputs.feesPctOfFob !== undefined) {
    checkRange(errors, "feesPctOfFob", inputs.feesPctOfFob, { min: 0, max: 1 });
  }
  if (inputs.internalTransportUsd !== undefined) {
    checkRange(errors, "internalTransportUsd", inputs.internalTransportUsd, { min: 0 });
  }
  checkRange(errors, "salePriceBs", inputs.salePriceBs, { min: 0 });
  checkRange(errors, "unitsPerMonth", inputs.unitsPerMonth, { min: 0 });
  if (inputs.contrabandPressure !== undefined) {
    checkRange(errors, "contrabandPressure", inputs.contrabandPressure, { min: 0, max: 1 });
  }
  if (inputs.targetMarginPct !== undefined && !Number.isFinite(inputs.targetMarginPct)) {
    errors.push("targetMarginPct:finite");
  }
  return errors;
}

/**
 * Seeded Monte Carlo following SPEC.md literally:
 *   ganancia (Bs) = ingresos (Bs) − landedBs,  landedBs = landedUsd * fxPay
 *   realMarginPct = ganancia / landedBs
 *   probLoss      = P(ganancia < 0)
 *   paybackMonths = month (fractional, approx.) when cumulative Bs revenue exceeds landedBs;
 *                   null in the output when stock sells out first or nothing is sold.
 * fxSell is accepted and validated but SPEC's formulas do not use it yet (see Límites).
 */
export function simulate(inputs: SimInputs, options: SimOptions = {}): SimOutputs {
  const errors = validateInputs(inputs);
  if (errors.length > 0) throw new Error(`Invalid inputs: ${errors.join("; ")}`);

  const n = options.n ?? DEFAULT_N;
  const seed = options.seed ?? DEFAULT_SEED;

  const ranges: Record<FactorName, Range> = {
    salePriceBs: inputs.salePriceBs,
    unitsPerMonth: inputs.unitsPerMonth,
    fxPay: inputs.fxPay,
    freightUsd: inputs.freightUsd,
    fobUnitUsd: inputs.fobUnitUsd,
    gaRate: inputs.gaRate,
    feesPctOfFob: inputs.feesPctOfFob ?? defaultFeesRange(),
    contrabandPressure: inputs.contrabandPressure ?? 0,
  };

  const rng = mulberry32(seed);
  // Inland transport may be a triangular range (route delay risk). It draws
  // from its own stream so the main sequence — and every seeded result for a
  // fixed transport — stays identical.
  const transportRng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const samples: Record<FactorName, number[]> = {
    salePriceBs: [],
    unitsPerMonth: [],
    fxPay: [],
    freightUsd: [],
    fobUnitUsd: [],
    gaRate: [],
    feesPctOfFob: [],
    contrabandPressure: [],
  };
  const margins: number[] = [];
  const profits: number[] = [];
  const paybacks: number[] = [];
  const target = inputs.targetMarginPct ?? 0;

  for (let s = 0; s < n; s++) {
    const v = {} as Record<FactorName, number>;
    for (const f of FACTORS) {
      const u = rng();
      v[f] = sample(ranges[f], u);
      samples[f].push(v[f]);
    }

    const transportUsd =
      inputs.internalTransportUsd === undefined
        ? 0
        : sample(inputs.internalTransportUsd, transportRng());
    const lc = landedCost({
      fobUnitUsd: v.fobUnitUsd,
      qty: inputs.qty,
      freightUsd: v.freightUsd,
      insurancePctOfFob: inputs.insurancePctOfFob,
      gaRate: v.gaRate,
      ivaRate: inputs.ivaRate,
      feesPctOfFob: v.feesPctOfFob,
      internalTransportUsd: transportUsd,
      applyGeneralRegime: inputs.applyGeneralRegime,
      gaCutPoints: inputs.gaCutPoints,
      gaBaseFreightShare: inputs.gaBaseFreightShare,
      gaBaseInsuranceShare: inputs.gaBaseInsuranceShare,
    });

    const pressure = Math.min(Math.max(v.contrabandPressure, 0), 1);
    const effPriceBs = v.salePriceBs * (1 - pressure);
    const revenueBs = effPriceBs * inputs.qty;
    const landedBs = lc.landedUsd * v.fxPay;
    const profitBs = revenueBs - landedBs;
    const marginPct = landedBs > 0 ? profitBs / landedBs : 0;
    profits.push(profitBs);
    margins.push(marginPct);

    // Payback: month in which cumulative Bs revenue exceeds landedBs.
    let payback = Infinity;
    if (landedBs <= 0) {
      payback = 0;
    } else if (v.unitsPerMonth > 0) {
      const monthlyRevenueBs = effPriceBs * v.unitsPerMonth;
      if (monthlyRevenueBs > 0) {
        const t = landedBs / monthlyRevenueBs;
        const monthsToSell = inputs.qty / v.unitsPerMonth;
        if (t <= monthsToSell) payback = t;
      }
    }
    paybacks.push(payback);
  }

  const naiveBase = likely(inputs.fobUnitUsd);
  const saleLikely = inputs.salePriceLikelyBs ?? likely(inputs.salePriceBs);
  const naiveMarginPct =
    naiveBase > 0 ? (saleLikely / inputs.fxToday - naiveBase) / naiveBase : 0;

  let loss = 0;
  let hitTarget = 0;
  let never = 0;
  for (let i = 0; i < n; i++) {
    if (profits[i] < 0) loss++;
    if (margins[i] >= target) hitTarget++;
    if (!Number.isFinite(paybacks[i])) never++;
  }

  const drivers: Driver[] = FACTORS.map((factor) => ({
    factor,
    spearman: spearman(samples[factor], profits),
  }))
    .filter((d) => Math.abs(d.spearman) >= MIN_DRIVER_RHO)
    .sort((a, b) => Math.abs(b.spearman) - Math.abs(a.spearman))
    .slice(0, 3);

  const pb = percentiles(paybacks);
  const paybackMonths: PaybackPercentiles = {
    p10: finiteOrNull(pb.p10),
    p50: finiteOrNull(pb.p50),
    p90: finiteOrNull(pb.p90),
  };

  return {
    naiveMarginPct,
    realMargin: percentiles(margins),
    probLoss: n > 0 ? loss / n : 0,
    probTarget: n > 0 ? hitTarget / n : 0,
    paybackMonths,
    paybackNeverPct: n > 0 ? never / n : 0,
    marginHistogram: histogram(margins),
    drivers,
    n,
    seed,
  };
}
