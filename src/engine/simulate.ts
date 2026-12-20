import { DEFAULT_FEES_PCT_OF_FOB_RANGE } from "../data";
import { landedCost } from "./landedCost";
import { isTri, mulberry32, triangular } from "./rng";
import type {
  Driver,
  FactorName,
  Percentiles,
  Range,
  SimInputs,
  SimOptions,
  SimOutputs,
  Tri,
} from "./types";

const DEFAULT_N = 10000;
const DEFAULT_SEED = 42;

/** Fixed order in which the PRNG is consumed, one draw per factor per scenario. */
const FACTORS: FactorName[] = [
  "salePriceBs",
  "unitsPerMonth",
  "fxSell",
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

/**
 * Seeded Monte Carlo per SPEC.md. All random inputs are triangular.
 * Real margin and profit are in USD at the selling rate (fxSell), so they compare
 * with the naive margin, which converts at today's rate (fxToday).
 * Payback is measured in Bs against landedBs = landedUsd * fxPay (SPEC).
 */
export function simulate(inputs: SimInputs, options: SimOptions = {}): SimOutputs {
  const n = options.n ?? DEFAULT_N;
  const seed = options.seed ?? DEFAULT_SEED;

  const ranges: Record<FactorName, Range> = {
    salePriceBs: inputs.salePriceBs,
    unitsPerMonth: inputs.unitsPerMonth,
    fxSell: inputs.fxSell,
    fxPay: inputs.fxPay,
    freightUsd: inputs.freightUsd,
    fobUnitUsd: inputs.fobUnitUsd,
    gaRate: inputs.gaRate,
    feesPctOfFob: inputs.feesPctOfFob ?? defaultFeesRange(),
    contrabandPressure: inputs.contrabandPressure ?? 0,
  };

  const rng = mulberry32(seed);
  const samples: Record<FactorName, number[]> = {
    salePriceBs: [],
    unitsPerMonth: [],
    fxSell: [],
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

    const lc = landedCost({
      fobUnitUsd: v.fobUnitUsd,
      qty: inputs.qty,
      freightUsd: v.freightUsd,
      insurancePctOfFob: inputs.insurancePctOfFob,
      gaRate: v.gaRate,
      ivaRate: inputs.ivaRate,
      feesPctOfFob: v.feesPctOfFob,
      internalTransportUsd: inputs.internalTransportUsd,
    });

    const pressure = Math.min(Math.max(v.contrabandPressure, 0), 1);
    const effPriceBs = v.salePriceBs * (1 - pressure);
    const revenueBs = effPriceBs * inputs.qty;

    const revenueUsd = v.fxSell > 0 ? revenueBs / v.fxSell : revenueBs > 0 ? Infinity : 0;
    const profitUsd = revenueUsd - lc.landedUsd;
    const marginPct = lc.landedUsd > 0 ? profitUsd / lc.landedUsd : 0;
    profits.push(profitUsd);
    margins.push(marginPct);

    // Payback: month in which cumulative Bs revenue exceeds landedBs.
    const landedBs = lc.landedUsd * v.fxPay;
    const monthlyRevenueBs = effPriceBs * v.unitsPerMonth;
    let payback = Infinity;
    if (landedBs <= 0) {
      payback = 0;
    } else if (monthlyRevenueBs > 0 && v.unitsPerMonth > 0) {
      const t = landedBs / monthlyRevenueBs;
      const monthsToSell = inputs.qty / v.unitsPerMonth;
      if (t <= monthsToSell) payback = t;
    }
    paybacks.push(payback);
  }

  const naiveBase = likely(inputs.fobUnitUsd);
  const naiveMarginPct =
    naiveBase > 0 && inputs.fxToday > 0
      ? (inputs.salePriceLikelyBs / inputs.fxToday - naiveBase) / naiveBase
      : 0;

  let loss = 0;
  let hitTarget = 0;
  for (let i = 0; i < n; i++) {
    if (profits[i] < 0) loss++;
    if (margins[i] >= target) hitTarget++;
  }

  const drivers: Driver[] = FACTORS.map((factor) => ({
    factor,
    spearman: spearman(samples[factor], profits),
  }))
    .filter((d) => d.spearman !== 0)
    .sort((a, b) => Math.abs(b.spearman) - Math.abs(a.spearman))
    .slice(0, 3);

  return {
    naiveMarginPct,
    realMargin: percentiles(margins),
    probLoss: n > 0 ? loss / n : 0,
    probTarget: n > 0 ? hitTarget / n : 0,
    paybackMonths: percentiles(paybacks),
    drivers,
    n,
    seed,
  };
}
