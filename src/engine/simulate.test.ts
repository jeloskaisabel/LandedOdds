import { describe, expect, it } from "vitest";
import { mulberry32, triangular } from "./rng";
import { simulate, spearman } from "./simulate";
import type { SimInputs } from "./types";

const apparel: SimInputs = {
  fobUnitUsd: 10,
  qty: 1000,
  freightUsd: 1500,
  gaRate: 0.3,
  fxToday: 12,
  fxPay: 12,
  fxSell: 12,
  salePriceLikelyBs: 260,
  salePriceBs: 260,
  unitsPerMonth: 100,
};

describe("rng", () => {
  it("is deterministic for a seed and stays in [0, 1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it("triangular sampling stays within bounds and hits the mode", () => {
    const t = { min: 1, mode: 3, max: 10 };
    const rng = mulberry32(7);
    const xs = Array.from({ length: 10000 }, () => triangular(t, rng()));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...xs)).toBeLessThanOrEqual(10);
    expect(triangular(t, 0)).toBe(1);
    expect(triangular(t, 1)).toBe(10);
    expect(triangular(t, (3 - 1) / (10 - 1))).toBeCloseTo(3, 6);
    expect(triangular({ min: 5, mode: 5, max: 5 }, 0.3)).toBe(5);
  });
});

describe("spearman", () => {
  it("is 1 for increasing, -1 for decreasing and 0 for constant", () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1, 10);
    expect(spearman([1, 2, 3, 4], [40, 30, 20, 10])).toBeCloseTo(-1, 10);
    expect(spearman([1, 1, 1, 1], [1, 2, 3, 4])).toBe(0);
  });
});

describe("simulate", () => {
  it("gives the same output for the same seed and a different one for another seed", () => {
    const inputs: SimInputs = {
      ...apparel,
      freightUsd: { min: 1000, mode: 1500, max: 2500 },
      salePriceBs: { min: 200, mode: 260, max: 320 },
      unitsPerMonth: { min: 60, mode: 100, max: 150 },
    };
    const a = simulate(inputs, { n: 2000, seed: 42 });
    const b = simulate(inputs, { n: 2000, seed: 42 });
    const c = simulate(inputs, { n: 2000, seed: 43 });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a.n).toBe(2000);
    expect(a.seed).toBe(42);
  });

  it("defaults to n=10000 and seed=42", () => {
    const out = simulate(apparel);
    expect(out.n).toBe(10000);
    expect(out.seed).toBe(42);
  });

  it("naive margin converts the sale price at today's rate, per SPEC", () => {
    const out = simulate({ ...apparel, fobUnitUsd: 4, salePriceLikelyBs: 120, fxToday: 12 }, { n: 10 });
    expect(out.naiveMarginPct).toBeCloseTo((120 / 12 - 4) / 4, 10); // 1.5
  });

  it("computes real margin, probLoss, probTarget and payback for fixed inputs", () => {
    // Hand check: landedUsd = 17,982.374 (apparel example); landedBs = 215,788.488.
    // Revenue = 260,000 Bs -> 21,666.6667 USD at fxSell 12. Profit = 3,684.2927 USD.
    // Margin = 3,684.2927 / 17,982.374 = 0.2048834...
    // Payback = 215,788.488 / (260 * 100) = 8.299557 months (<= 10 months to sell).
    const out = simulate({ ...apparel, feesPctOfFob: 0.05 }, { n: 500, seed: 1 });
    const margin = (260000 / 12 - 17982.374) / 17982.374;
    expect(out.realMargin.p10).toBeCloseTo(margin, 8);
    expect(out.realMargin.p50).toBeCloseTo(margin, 8);
    expect(out.realMargin.p90).toBeCloseTo(margin, 8);
    expect(out.probLoss).toBe(0);
    expect(out.probTarget).toBe(1);
    expect(out.paybackMonths.p50).toBeCloseTo(215788.488 / 26000, 6);
    expect(out.drivers).toEqual([]); // nothing random
  });

  it("probLoss is 1 when the sale price cannot cover landed cost, and payback is Infinity if stock sells out first", () => {
    const out = simulate({ ...apparel, salePriceBs: 200, salePriceLikelyBs: 200 }, { n: 100 });
    expect(out.probLoss).toBe(1);
    expect(out.realMargin.p50).toBeLessThan(0);
    expect(out.probTarget).toBe(0);
    expect(out.paybackMonths.p50).toBe(Infinity);
  });

  it("probTarget uses the user's target margin", () => {
    const inputs: SimInputs = {
      ...apparel,
      salePriceBs: { min: 200, mode: 260, max: 320 },
    };
    const out = simulate(inputs, { n: 5000, seed: 42 });
    expect(out.probTarget).toBeGreaterThan(0);
    expect(out.probTarget).toBeLessThan(1);
    expect(out.probTarget).toBeGreaterThanOrEqual(1 - out.probLoss);
    const strict = simulate({ ...inputs, targetMarginPct: 0.2 }, { n: 5000, seed: 42 });
    expect(strict.probTarget).toBeLessThan(out.probTarget);
  });

  it("percentiles are ordered, probabilities in [0,1], top-3 drivers ranked by |Spearman|", () => {
    const inputs: SimInputs = {
      ...apparel,
      freightUsd: { min: 1000, mode: 1500, max: 2500 },
      fxPay: { min: 11.5, mode: 12, max: 13.2 },
      fxSell: { min: 11.5, mode: 12, max: 13.2 },
      salePriceBs: { min: 200, mode: 260, max: 320 },
      unitsPerMonth: { min: 60, mode: 100, max: 150 },
    };
    const out = simulate(inputs, { n: 10000, seed: 42 });
    expect(out.realMargin.p10).toBeLessThanOrEqual(out.realMargin.p50);
    expect(out.realMargin.p50).toBeLessThanOrEqual(out.realMargin.p90);
    expect(out.paybackMonths.p10).toBeLessThanOrEqual(out.paybackMonths.p50);
    expect(out.paybackMonths.p50).toBeLessThanOrEqual(out.paybackMonths.p90);
    expect(out.probLoss).toBeGreaterThanOrEqual(0);
    expect(out.probLoss).toBeLessThanOrEqual(1);
    expect(out.drivers.length).toBeGreaterThan(0);
    expect(out.drivers.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < out.drivers.length; i++) {
      expect(Math.abs(out.drivers[i].spearman)).toBeLessThanOrEqual(
        Math.abs(out.drivers[i - 1].spearman),
      );
    }
    // The widest range (sale price, ±23%) should be the main driver.
    expect(out.drivers[0].factor).toBe("salePriceBs");
    expect(out.drivers[0].spearman).toBeGreaterThan(0.7);
  });

  it("fxSell depreciation reduces the USD margin; contraband pressure lowers the effective price", () => {
    const base = simulate({ ...apparel, fxSell: 12 }, { n: 10 });
    const weakerBs = simulate({ ...apparel, fxSell: 13.2 }, { n: 10 });
    expect(weakerBs.realMargin.p50).toBeLessThan(base.realMargin.p50);

    const pressured = simulate(
      { ...apparel, feesPctOfFob: 0.05, contrabandPressure: 0.2 },
      { n: 10 },
    );
    // Revenue drops 20%: 208,000 / 12 = 17,333.33 USD < landed 17,982.374.
    expect(pressured.realMargin.p50).toBeCloseTo((208000 / 12 - 17982.374) / 17982.374, 8);
    expect(pressured.probLoss).toBe(1);
  });

  it("never returns NaN with edge inputs", () => {
    const cases: SimInputs[] = [
      { ...apparel, fobUnitUsd: 0, qty: 0, freightUsd: 0, gaRate: 0, salePriceBs: 0, salePriceLikelyBs: 0, fxToday: 0, fxPay: 0, fxSell: 0 },
      { ...apparel, unitsPerMonth: 0 },
      { ...apparel, fxSell: 0 },
      { ...apparel, qty: 1, unitsPerMonth: { min: 0, mode: 0, max: 0 } },
      { ...apparel, contrabandPressure: 1 },
      { ...apparel, contrabandPressure: { min: 0, mode: 0.5, max: 1 } },
    ];
    for (const inputs of cases) {
      const out = simulate(inputs, { n: 200, seed: 42 });
      const numbers = [
        out.naiveMarginPct,
        out.realMargin.p10,
        out.realMargin.p50,
        out.realMargin.p90,
        out.probLoss,
        out.probTarget,
        out.paybackMonths.p10,
        out.paybackMonths.p50,
        out.paybackMonths.p90,
        ...out.drivers.map((d) => d.spearman),
      ];
      for (const x of numbers) expect(Number.isNaN(x)).toBe(false);
      expect(out.probLoss).toBeGreaterThanOrEqual(0);
      expect(out.probLoss).toBeLessThanOrEqual(1);
    }
  });

  it("handles zero sales per month without NaN in percentiles", () => {
    const out = simulate({ ...apparel, unitsPerMonth: 0 }, { n: 100 });
    expect(out.paybackMonths.p10).toBe(Infinity);
    expect(out.paybackMonths.p50).toBe(Infinity);
    expect(out.paybackMonths.p90).toBe(Infinity);
  });
});
