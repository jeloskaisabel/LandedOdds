import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  benefitActiveAt,
  courierEligible,
  generalRegimeGaRate,
  maxUnitsForCapital,
  verdictTone,
  shippingModeForFob,
} from "./checks.js";
import { landedCost } from "./landedCost.js";
import { simulate } from "./simulate.js";
import type { SimInputs } from "./types.js";

describe("2026 tariff law (DS 5646) and GA benefit expiry", () => {
  it("cuts 5 percentage points and floors at 0", () => {
    expect(generalRegimeGaRate(0.4)).toBeCloseTo(0.35, 10);
    expect(generalRegimeGaRate(0.3)).toBeCloseTo(0.25, 10);
    expect(generalRegimeGaRate(0.1)).toBeCloseTo(0.05, 10);
    expect(generalRegimeGaRate(0.05)).toBe(0);
    expect(generalRegimeGaRate(0)).toBe(0);
  });

  it("arrival date = today + transit days, and the benefit is active only if arrival <= validUntil", () => {
    expect(addDaysIso("2026-12-20", 10)).toBe("2026-12-30");
    expect(addDaysIso("2026-12-20", 45)).toBe("2027-02-03");
    expect(benefitActiveAt("2026-12-31", "2026-12-31")).toBe(true);
    expect(benefitActiveAt("2026-12-31", "2026-12-30")).toBe(true);
    expect(benefitActiveAt("2026-12-31", "2027-01-01")).toBe(false);
    expect(benefitActiveAt("2026-12-31", "2027-02-03")).toBe(false);
  });

  it("simulating a benefit that expires before arrival: 0% now vs category rate under DS 5646 later", () => {
    const base: SimInputs = {
      fobUnitUsd: 3.2,
      qty: 200,
      freightUsd: 400,
      gaRate: 0, // DS 5518, 0% until 2026-12-31
      fxToday: 12,
      fxPay: 12,
      salePriceBs: 80,
      unitsPerMonth: 40,
      feesPctOfFob: 0.05,
    };
    const arrival = addDaysIso("2026-12-20", 45); // 2027-02-03, after validUntil
    expect(benefitActiveAt("2026-12-31", arrival)).toBe(false);

    const renewed = simulate(base, { n: 50 });
    const expired = simulate({ ...base, gaRate: 0.15 }, { n: 50 }); // category 10–20%, mid 15%
    const landedRenewed = landedCost({
      fobUnitUsd: 3.2, qty: 200, freightUsd: 400, gaRate: 0, feesPctOfFob: 0.05,
    });
    const landedExpired = landedCost({
      fobUnitUsd: 3.2, qty: 200, freightUsd: 400, gaRate: 0.15, feesPctOfFob: 0.05,
    });
    expect(landedRenewed.gaUsd).toBe(0);
    expect(landedExpired.effectiveGaRate).toBeCloseTo(0.1, 10); // 15% − 5 pp
    expect(landedExpired.gaUsd).toBeGreaterThan(0);
    expect(landedExpired.landedUsd).toBeGreaterThan(landedRenewed.landedUsd);
    expect(expired.realMargin.p50).toBeLessThan(renewed.realMargin.p50);
    expect(expired.probLoss).toBeGreaterThanOrEqual(renewed.probLoss);
  });
});

describe("capital → max units", () => {
  it("divides capital by landed cost per unit and rounds down", () => {
    const lc = landedCost({ fobUnitUsd: 3.2, qty: 20, freightUsd: 120, gaRate: 0, feesPctOfFob: 0.02, internalTransportUsd: 30 });
    const perUnit = lc.landedUsd / 20;
    expect(maxUnitsForCapital(1000, perUnit)).toBe(Math.floor(1000 / perUnit));
    expect(maxUnitsForCapital(1000, 45.5)).toBe(21);
    expect(maxUnitsForCapital(100, 45.5)).toBe(2);
    expect(maxUnitsForCapital(0, 45.5)).toBe(0);
    expect(maxUnitsForCapital(1000, 0)).toBe(0);
    expect(maxUnitsForCapital(Number.NaN, 10)).toBe(0);
  });
});

describe("verdict words match the numbers", () => {
  it("8+ of 10 only says Te conviene with typical margin ≥ 15 %", () => {
    expect(verdictTone(8, 0.15)).toBe("ok");
    expect(verdictTone(10, 0.3)).toBe("ok");
    expect(verdictTone(8, 0.149)).toBe("risky");
    expect(verdictTone(7, 0.3)).toBe("risky");
    expect(verdictTone(5, 0.02)).toBe("risky");
    expect(verdictTone(4, 0.3)).toBe("no");
    expect(verdictTone(0, -0.5)).toBe("no");
  });
});

describe("courier rule and shipping mode", () => {
  const limits = { maxFobUsd: 1000, maxKg: 40 };
  it("courier only when FOB ≤ $us 1,000 and weight ≤ 40 kg", () => {
    expect(courierEligible(640, 10, limits)).toBe(true);
    expect(courierEligible(1000, 40, limits)).toBe(true);
    expect(courierEligible(1000.01, 10, limits)).toBe(false);
    expect(courierEligible(640, 40.5, limits)).toBe(false);
  });

  it("mode from order size: courier, consolidated sea, container", () => {
    const t = { courierMaxUsd: 1000, containerFromUsd: 20000 };
    expect(shippingModeForFob(640, t)).toBe("courier");
    expect(shippingModeForFob(1000, t)).toBe("courier");
    expect(shippingModeForFob(1001, t)).toBe("consolidated");
    expect(shippingModeForFob(19999, t)).toBe("consolidated");
    expect(shippingModeForFob(20000, t)).toBe("container");
  });
});
