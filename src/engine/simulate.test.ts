import { describe, expect, it } from "vitest";
import { mulberry32, triangular } from "./rng.js";
import { MIN_DRIVER_RHO, simulate, spearman, validateInputs } from "./simulate.js";
import type { SimInputs } from "./types.js";

/**
 * Apparel example: FOB 10,000 USD (10 x 1000 units), GA 30%, IVA 14.94% on CIF+GA.
 * Freight of 1,500 USD is an assumed figure (the Detodo guide gives only FOB and GA).
 * Under DS 5646 (2026): CIF 11,700; GA 30%−5pp=25% on 10,000+150+20=10,170 -> 2,542.5;
 * IVA 14.94% of 14,242.5 = 2,127.8295; fees 500; landed 16,870.3295.
 */
const apparel: SimInputs = {
  fobUnitUsd: 10,
  qty: 1000,
  freightUsd: 1500,
  gaRate: 0.3,
  fxToday: 12,
  fxPay: 12,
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
    const out = simulate(
      { ...apparel, fobUnitUsd: 4, salePriceBs: 120, salePriceLikelyBs: 120, fxToday: 12 },
      { n: 10 },
    );
    expect(out.naiveMarginPct).toBeCloseTo((120 / 12 - 4) / 4, 10); // 1.5
  });

  it("computes real margin, probLoss, probTarget and payback for fixed inputs", () => {
    // Hand check: landedUsd = 16,870.3295; landedBs = 16,870.3295 * 12 = 202,443.954.
    // Revenue = 260,000 Bs. Margin = (260,000 − 202,443.954) / 202,443.954.
    // Payback = 202,443.954 / (260 * 100) = 7.7863 months (<= 10 months to sell).
    const out = simulate({ ...apparel, feesPctOfFob: 0.05 }, { n: 500, seed: 1 });
    const margin = (260000 - 202443.954) / 202443.954;
    expect(out.realMargin.p10).toBeCloseTo(margin, 8);
    expect(out.realMargin.p50).toBeCloseTo(margin, 8);
    expect(out.realMargin.p90).toBeCloseTo(margin, 8);
    expect(out.probLoss).toBe(0);
    expect(out.probTarget).toBe(1);
    expect(out.paybackMonths.p50).toBeCloseTo(202443.954 / 26000, 6);
    expect(out.paybackNeverPct).toBe(0);
    expect(out.drivers).toEqual([]); // nothing random
  });

  it("probLoss is 1 when the sale price cannot cover landed cost, and payback is null if stock sells out first", () => {
    const out = simulate({ ...apparel, salePriceBs: 200, salePriceLikelyBs: 200 }, { n: 100 });
    expect(out.probLoss).toBe(1);
    expect(out.realMargin.p50).toBeLessThan(0);
    expect(out.probTarget).toBe(0);
    expect(out.paybackMonths.p10).toBeNull();
    expect(out.paybackMonths.p50).toBeNull();
    expect(out.paybackMonths.p90).toBeNull();
    expect(out.paybackNeverPct).toBe(1);
  });

  it("payback and probLoss agree when fxPay differs from fxSell", () => {
    // Price 230 Bs: revenue 230,000 Bs > landedBs 202,443.954 -> profit and a finite payback.
    // fxSell is not used by SPEC's core formulas.
    const out = simulate(
      { ...apparel, feesPctOfFob: 0.05, salePriceBs: 230, fxSell: 13.2 },
      { n: 100 },
    );
    expect(out.probLoss).toBe(0);
    expect(out.paybackMonths.p50).toBeCloseTo(202443.954 / 23000, 6);
    expect(out.realMargin.p50).toBeGreaterThan(0);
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
      salePriceBs: { min: 200, mode: 260, max: 320 },
      unitsPerMonth: { min: 60, mode: 100, max: 150 },
    };
    const out = simulate(inputs, { n: 10000, seed: 42 });
    expect(out.realMargin.p10).toBeLessThanOrEqual(out.realMargin.p50);
    expect(out.realMargin.p50).toBeLessThanOrEqual(out.realMargin.p90);
    expect(out.probLoss).toBeGreaterThanOrEqual(0);
    expect(out.probLoss).toBeLessThanOrEqual(1);
    expect(out.drivers.length).toBeGreaterThan(0);
    expect(out.drivers.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < out.drivers.length; i++) {
      expect(Math.abs(out.drivers[i].spearman)).toBeLessThanOrEqual(
        Math.abs(out.drivers[i - 1].spearman),
      );
    }
    for (const d of out.drivers) {
      expect(Math.abs(d.spearman)).toBeGreaterThanOrEqual(MIN_DRIVER_RHO);
      expect(d.factor).not.toBe("unitsPerMonth"); // affects payback, not profit
    }
    // The widest range (sale price, ±23%) should be the main driver.
    expect(out.drivers[0].factor).toBe("salePriceBs");
    expect(out.drivers[0].spearman).toBeGreaterThan(0.7);
  });

  it("a weaker Bs at payment (higher fxPay) reduces the Bs margin; contraband pressure lowers the effective price", () => {
    const base = simulate({ ...apparel, feesPctOfFob: 0.05 }, { n: 10 });
    const weakerBs = simulate({ ...apparel, feesPctOfFob: 0.05, fxPay: 13.2 }, { n: 10 });
    expect(weakerBs.realMargin.p50).toBeLessThan(base.realMargin.p50);
    // landedBs = 16,870.3295 * 13.2 = 222,688.3494; margin = (260,000 - 222,688.3494) / 222,688.3494.
    expect(weakerBs.realMargin.p50).toBeCloseTo((260000 - 222688.3494) / 222688.3494, 8);

    const pressured = simulate(
      { ...apparel, feesPctOfFob: 0.05, contrabandPressure: 0.3 },
      { n: 10 },
    );
    // Revenue drops 30%: 182,000 Bs < landedBs 202,443.954.
    expect(pressured.realMargin.p50).toBeCloseTo((182000 - 202443.954) / 202443.954, 8);
    expect(pressured.probLoss).toBe(1);
  });

  it("handles an extreme but valid exchange-rate move (2x) without NaN", () => {
    const out = simulate({ ...apparel, fxPay: 24, salePriceBs: 600 }, { n: 1000, seed: 42 });
    for (const x of [out.realMargin.p10, out.realMargin.p50, out.realMargin.p90, out.probLoss]) {
      expect(Number.isNaN(x)).toBe(false);
      expect(Number.isFinite(x)).toBe(true);
    }
    expect(out.probLoss).toBe(0); // 600,000 Bs vs landedBs 404,887.9
    expect(out.realMargin.p50).toBeGreaterThan(0);
  });

  it("never returns NaN with valid edge inputs and serializes to JSON cleanly", () => {
    const edge: SimInputs[] = [
      { ...apparel, fobUnitUsd: 0, qty: 0, freightUsd: 0, gaRate: 0, salePriceBs: 0, fxPay: 1 },
      { ...apparel, unitsPerMonth: 0 },
      { ...apparel, qty: 1, unitsPerMonth: { min: 0, mode: 0, max: 0 } },
      { ...apparel, contrabandPressure: 1 },
      { ...apparel, contrabandPressure: { min: 0, mode: 0.5, max: 1 } },
      { ...apparel, salePriceBs: 200 }, // never pays back -> null
    ];
    for (const inputs of edge) {
      const out = simulate(inputs, { n: 200, seed: 42 });
      const numbers = [
        out.naiveMarginPct,
        out.realMargin.p10,
        out.realMargin.p50,
        out.realMargin.p90,
        out.probLoss,
        out.probTarget,
        out.paybackNeverPct,
        ...out.drivers.map((d) => d.spearman),
      ];
      for (const x of numbers) expect(Number.isNaN(x)).toBe(false);
      expect(out.probLoss).toBeGreaterThanOrEqual(0);
      expect(out.probLoss).toBeLessThanOrEqual(1);

      // JSON round-trip: no Infinity or NaN may leak (they would become null silently).
      const text = JSON.stringify(out);
      expect(text).not.toContain("Infinity");
      expect(text).not.toContain("NaN");
      expect(JSON.parse(text)).toEqual(out);
    }
  });

  it("handles zero sales per month without NaN: payback is null and paybackNeverPct is 1", () => {
    const out = simulate({ ...apparel, unitsPerMonth: 0 }, { n: 100 });
    expect(out.paybackMonths.p10).toBeNull();
    expect(out.paybackMonths.p50).toBeNull();
    expect(out.paybackMonths.p90).toBeNull();
    expect(out.paybackNeverPct).toBe(1);
  });

  it("returns a margin histogram that covers every scenario", () => {
    const out = simulate(
      {
        ...apparel,
        salePriceBs: { min: 200, mode: 260, max: 320 },
        freightUsd: { min: 1000, mode: 1500, max: 2500 },
      },
      { n: 5000, seed: 42 },
    );
    expect(out.marginHistogram.length).toBeGreaterThan(1);
    const total = out.marginHistogram.reduce((s, b) => s + b.count, 0);
    expect(total).toBe(5000);
    for (const b of out.marginHistogram) {
      expect(b.count).toBeGreaterThanOrEqual(0);
      expect(b.x0).toBeLessThanOrEqual(b.x1);
    }
    // JSON-safe too.
    expect(JSON.parse(JSON.stringify(out))).toEqual(out);
  });

  it("validates inputs and throws on invalid values instead of coercing", () => {
    expect(validateInputs(apparel)).toEqual([]);
    const bad: SimInputs[] = [
      { ...apparel, fxToday: 0 },
      { ...apparel, fxPay: 0 },
      { ...apparel, fxSell: 0 },
      { ...apparel, qty: -10 },
      { ...apparel, salePriceBs: -5 },
      { ...apparel, gaRate: 1.5 },
      { ...apparel, contrabandPressure: 2 },
      { ...apparel, fxPay: { min: 13, mode: 12, max: 14 } },
      { ...apparel, freightUsd: { min: 1000, mode: 500, max: 1500 } },
    ];
    for (const inputs of bad) {
      expect(validateInputs(inputs).length).toBeGreaterThan(0);
      expect(() => simulate(inputs, { n: 10 })).toThrow(/Invalid inputs/);
    }
  });

  it("accepts a triangular inland transport (route delay risk) without touching fixed results", () => {
    const fixed = simulate({ ...apparel, internalTransportUsd: 250 }, { n: 500, seed: 42 });
    const risky = { ...apparel, internalTransportUsd: { min: 250, mode: 400, max: 900 } };
    expect(validateInputs(risky)).toEqual([]);
    expect(validateInputs({ ...apparel, internalTransportUsd: { min: 250, mode: 400, max: 900 } })).toEqual([]);
    expect(validateInputs({ ...apparel, internalTransportUsd: -1 }).length).toBeGreaterThan(0);
    const a = simulate(risky, { n: 500, seed: 42 });
    const b = simulate(risky, { n: 500, seed: 42 });
    expect(a).toEqual(b);
    expect(Number.isFinite(a.realMargin.p50)).toBe(true);
    // Wider inland cost cannot improve the median margin.
    expect(a.realMargin.p50).toBeLessThanOrEqual(fixed.realMargin.p50);
  });
});
