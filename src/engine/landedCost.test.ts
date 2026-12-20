import { describe, expect, it } from "vitest";
import { landedCost } from "./landedCost";

describe("landedCost", () => {
  it("apparel example (Detodo guide): FOB 10,000, GA 30%, IVA 14.94% on CIF+GA", () => {
    const r = landedCost({ fobUnitUsd: 10, qty: 1000, freightUsd: 1500, gaRate: 0.3 });
    expect(r.fobUsd).toBeCloseTo(10000, 6);
    expect(r.insuranceUsd).toBeCloseTo(200, 6); // 2% of FOB
    expect(r.cifUsd).toBeCloseTo(11700, 6);
    expect(r.gaUsd).toBeCloseTo(3510, 6); // 30% of CIF
    expect(r.ivaUsd).toBeCloseTo(2272.374, 6); // 14.94% of 15,210
    expect(r.feesUsd).toBeCloseTo(500, 6); // 5% of FOB
    expect(r.landedUsd).toBeCloseTo(17982.374, 6);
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
    expect(r.gaUsd).toBeCloseTo(10.2, 6);
    expect(r.ivaUsd).toBeCloseTo(16.76268, 6); // 112.2 * 0.1494
    expect(r.feesUsd).toBeCloseTo(5, 6);
    expect(r.landedUsd).toBeCloseTo(133.96268, 6);
  });

  it("fees are 4% of FOB plus internal transport, and can be overridden", () => {
    const base = { fobUnitUsd: 10, qty: 100, freightUsd: 100, gaRate: 0.1, ivaRate: 0 };
    const r = landedCost({ ...base, feesPctOfFob: 0.04, internalTransportUsd: 25 });
    expect(r.cifUsd).toBeCloseTo(1120, 6);
    expect(r.gaUsd).toBeCloseTo(112, 6);
    expect(r.feesUsd).toBeCloseTo(65, 6); // 40 + 25
    expect(r.landedUsd).toBeCloseTo(1297, 6);

    const explicit = landedCost({ ...base, feesUsd: 70 });
    expect(explicit.feesUsd).toBe(70);
    expect(explicit.landedUsd).toBeCloseTo(1302, 6);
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
    expect(r.gaUsd).toBeCloseTo(203, 6);
    expect(r.ivaUsd).toBeCloseTo(1218 * 0.13, 6);
  });
});
