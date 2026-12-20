import { describe, expect, it } from "vitest";
import { landedCost } from "./landedCost.js";

describe("landedCost — DS 5646 2026 general regime", () => {
  it("apparel example (Detodo guide): FOB 10,000, GA 30% → 25% on FOB + 10% freight + 10% insurance", () => {
    const r = landedCost({ fobUnitUsd: 10, qty: 1000, freightUsd: 1500, gaRate: 0.3 });
    expect(r.fobUsd).toBeCloseTo(10000, 6);
    expect(r.insuranceUsd).toBeCloseTo(200, 6); // 2% of FOB
    expect(r.cifUsd).toBeCloseTo(11700, 6);
    expect(r.effectiveGaRate).toBeCloseTo(0.25, 10); // 30% − 5 pp
    expect(r.gaBaseUsd).toBeCloseTo(10170, 6); // 10000 + 150 + 20
    expect(r.gaUsd).toBeCloseTo(2542.5, 6); // 25% of 10,170
    expect(r.ivaUsd).toBeCloseTo(2127.8295, 6); // 14.94% of CIF + GA = 14,242.5
    expect(r.feesUsd).toBeCloseTo(500, 6); // 5% of FOB
    expect(r.landedUsd).toBeCloseTo(16870.3295, 6);
  });

  it("cut never goes below 0 (5% → 0%, 0% benefit stays 0%)", () => {
    const five = landedCost({ fobUnitUsd: 10, qty: 100, freightUsd: 100, gaRate: 0.05 });
    expect(five.effectiveGaRate).toBe(0);
    expect(five.gaUsd).toBe(0);
    const benefit = landedCost({ fobUnitUsd: 10, qty: 100, freightUsd: 100, gaRate: 0 });
    expect(benefit.effectiveGaRate).toBe(0);
    expect(benefit.gaUsd).toBe(0);
  });

  it("GA 0% and IVA 0%: only CIF and fees", () => {
    const r = landedCost({ fobUnitUsd: 2, qty: 500, freightUsd: 300, gaRate: 0, ivaRate: 0 });
    expect(r.fobUsd).toBeCloseTo(1000, 6);
    expect(r.insuranceUsd).toBeCloseTo(20, 6);
    expect(r.cifUsd).toBeCloseTo(1320, 6);
    expect(r.gaUsd).toBe(0);
    expect(r.ivaUsd).toBe(0);
    expect(r.feesUsd).toBeCloseTo(50, 6);
    expect(r.landedUsd).toBeCloseTo(1370, 6);
  });

  it("qty 1, no freight: small parcel hand calculation", () => {
    const r = landedCost({ fobUnitUsd: 100, qty: 1, freightUsd: 0, gaRate: 0.1 });
    expect(r.insuranceUsd).toBeCloseTo(2, 6);
    expect(r.cifUsd).toBeCloseTo(102, 6);
    expect(r.gaBaseUsd).toBeCloseTo(100.2, 6); // 100 + 0 + 0.2
    expect(r.effectiveGaRate).toBeCloseTo(0.05, 10);
    expect(r.gaUsd).toBeCloseTo(5.01, 6);
    expect(r.ivaUsd).toBeCloseTo(107.01 * 0.1494, 6);
    expect(r.feesUsd).toBeCloseTo(5, 6);
    expect(r.landedUsd).toBeCloseTo(102 + 5.01 + 107.01 * 0.1494 + 5, 6);
  });

  it("fees are 4% of FOB plus internal transport, and can be overridden", () => {
    const base = { fobUnitUsd: 10, qty: 100, freightUsd: 100, gaRate: 0.1, ivaRate: 0 };
    const r = landedCost({ ...base, feesPctOfFob: 0.04, internalTransportUsd: 25 });
    expect(r.cifUsd).toBeCloseTo(1120, 6);
    expect(r.gaUsd).toBeCloseTo(50.6, 6); // 5% of (1000 + 10 + 2)
    expect(r.feesUsd).toBeCloseTo(65, 6); // 40 + 25
    expect(r.landedUsd).toBeCloseTo(1235.6, 6);

    const explicit = landedCost({ ...base, feesUsd: 70 });
    expect(explicit.feesUsd).toBe(70);
    expect(explicit.landedUsd).toBeCloseTo(1240.6, 6);
  });

  it("IVA rate is configurable and explicit insurance overrides the 2% default", () => {
    const r = landedCost({
      fobUnitUsd: 10,
      qty: 100,
      freightUsd: 0,
      insuranceUsd: 15,
      gaRate: 0.2,
      ivaRate: 0.13,
    });
    expect(r.insuranceUsd).toBe(15);
    expect(r.cifUsd).toBeCloseTo(1015, 6);
    expect(r.gaBaseUsd).toBeCloseTo(1001.5, 6); // 1000 + 0 + 1.5
    expect(r.gaUsd).toBeCloseTo(1001.5 * 0.15, 6);
    expect(r.ivaUsd).toBeCloseTo((1015 + 1001.5 * 0.15) * 0.13, 6);
  });

  it("applyGeneralRegime: false keeps the plain SPEC formula (GA on CIF, no cut)", () => {
    const r = landedCost({
      fobUnitUsd: 10,
      qty: 1000,
      freightUsd: 1500,
      gaRate: 0.3,
      applyGeneralRegime: false,
    });
    expect(r.gaBaseUsd).toBeCloseTo(11700, 6);
    expect(r.gaUsd).toBeCloseTo(3510, 6);
    expect(r.ivaUsd).toBeCloseTo(2272.374, 6);
    expect(r.landedUsd).toBeCloseTo(17982.374, 6);
  });
});
