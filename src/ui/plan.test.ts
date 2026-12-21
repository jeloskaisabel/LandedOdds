import { describe, expect, it } from "vitest";

import { landedCost } from "../engine";
import { initialForm, normalize, withAutoFob } from "./form";
import { affordableUnits, planFor, TODAY_ISO } from "./plan";

describe("capital → affordable units (USD / USD, never Bs)", () => {
  it("divides dollars of capital by the landed cost per unit in dollars", () => {
    // $us 1.000 of capital and a product landing at ~$us 8–10 per unit must
    // buy ~100 units, not 9 (that would be dividing by the Bs price).
    let form = withAutoFob(initialForm(), 8);
    form = normalize({ ...form, units: 100, capitalUsd: 1000 });
    const plan = planFor(form, TODAY_ISO);
    const units = affordableUnits(form, plan);
    expect(units).toBeGreaterThan(50);
    // Self-consistent with the engine: floor(capital / (landedUsd / qty)) === qty.
    const lc = landedCost({
      fobUnitUsd: form.fobMode,
      qty: units,
      freightUsd: form.freightMode,
      gaRate: plan.gaRate,
      feesPctOfFob: plan.feesPctOfFobMode,
      internalTransportUsd: form.internalTransportUsd,
    });
    expect(Math.floor(1000 / (lc.landedUsd / units) + 1e-9)).toBe(units);
    // Dividing by the Bs landed cost would give ~9 units; USD / USD gives ~85.
    expect(units).toBeGreaterThan(50);
  });
});
