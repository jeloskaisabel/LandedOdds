import { describe, expect, it } from "vitest";
import { CATEGORIES, IVA_RATE, fxData } from "../data";

describe("data", () => {
  it("loads categories, IVA and FX from data/*.json", () => {
    expect(CATEGORIES.length).toBeGreaterThan(0);
    expect(IVA_RATE).toBe(0.1494);
    expect(fxData.official).toBeGreaterThan(0);
  });
});
