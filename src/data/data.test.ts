import { describe, expect, it } from "vitest";
import { CATEGORIES, IVA_RATE, fxData } from ".";

describe("data", () => {
  it("loads categories, IVA and FX from data/*.json", () => {
    expect(CATEGORIES.length).toBeGreaterThan(0);
    expect(IVA_RATE).toBe(0.1494);
    expect(fxData.official).toBeGreaterThan(0);
  });

  it("every category carries freight and inland transport assumptions (Bolivia has no coast)", () => {
    for (const c of CATEGORIES) {
      expect(c.freightUsdRange[0]).toBeGreaterThanOrEqual(0);
      expect(c.freightUsdRange[0]).toBeLessThanOrEqual(c.freightUsdRange[1]);
      expect(c.freightUsdRange[1]).toBeLessThanOrEqual(c.freightUsdRange[2]);
      expect(c.internalTransportUsd).toBeGreaterThan(0);
    }
  });
});
