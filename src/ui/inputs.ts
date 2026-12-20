import type { Range, SimInputs } from "../engine";
import type { WhatIf } from "@/components/blocks/simulator/WhatIf";
import type { FormState } from "./form";
import type { Plan } from "./plan";

export function toSimInputs(f: FormState, plan: Plan): SimInputs {
  return {
    fobUnitUsd: { min: f.fobMin, mode: f.fobMode, max: f.fobMax },
    qty: f.units,
    freightUsd: { min: f.freightMin, mode: f.freightMode, max: f.freightMax },
    internalTransportUsd: {
      min: f.transportMin,
      mode: f.internalTransportUsd,
      max: f.transportMax,
    },
    gaRate: plan.gaRate,
    feesPctOfFob: {
      min: plan.feesPctOfFobRange[0],
      mode: plan.feesPctOfFobMode,
      max: plan.feesPctOfFobRange[1],
    },
    fxToday: f.fxToday,
    fxPay: { min: f.fxPayMin, mode: f.fxPayMode, max: f.fxPayMax },
    salePriceBs: { min: f.saleMin, mode: f.saleMode, max: f.saleMax },
    unitsPerMonth: f.unitsPerMonth,
    contrabandPressure: f.contrabandPct / 100,
    targetMarginPct: f.targetPct / 100,
  };
}

function shiftRange(r: Range, delta: number): Range {
  const clamp = (v: number) => Math.max(0.01, v + delta);
  return typeof r === "number"
    ? clamp(r)
    : { min: clamp(r.min), mode: clamp(r.mode), max: clamp(r.max) };
}

function scaleRange(r: Range, factor: number): Range {
  return typeof r === "number"
    ? r * factor
    : { min: r.min * factor, mode: r.mode * factor, max: r.max * factor };
}

/** Re-run the engine on the inputs with the what-if changes applied. */
export function applyWhatIf(inputs: SimInputs, w: WhatIf): SimInputs {
  if (w.fxDelta === 0 && w.discountPct === 0) return inputs;
  return {
    ...inputs,
    fxPay: shiftRange(inputs.fxPay, w.fxDelta),
    salePriceBs: scaleRange(inputs.salePriceBs, 1 - w.discountPct / 100),
  };
}
