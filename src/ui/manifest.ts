import { landedCost } from "../engine";
import type { Plan } from "./plan";
import type { FormState } from "./SimulatorForm";

export type ManifestKey =
  | "fob"
  | "freight"
  | "insurance"
  | "ga"
  | "iva"
  | "fees"
  | "transport";

export interface ManifestLine {
  key: ManifestKey;
  /** Manifest line number, "01"…"07". */
  no: string;
  /** This step's amount in USD. */
  amountUsd: number;
  /** Running total in USD after this line. */
  cumulativeUsd: number;
}

export interface Manifest {
  lines: ManifestLine[];
  landedUsd: number;
  landedBs: number;
  perUnitBs: number;
  saleBs: number;
  fxPay: number;
  units: number;
}

/**
 * The cost manifest: the engine's landedCost() evaluated at the "likely"
 * (mode) values of every range. All figures come from the engine — the UI
 * only decides which likely values to show.
 */
export function buildManifest(
  f: FormState,
  plan: Pick<Plan, "gaRate" | "feesPctOfFobMode">,
): Manifest {
  const lc = landedCost({
    fobUnitUsd: f.fobMode,
    qty: f.units,
    freightUsd: f.freightMode,
    gaRate: plan.gaRate,
    feesPctOfFob: plan.feesPctOfFobMode,
    internalTransportUsd: f.internalTransportUsd,
  });
  const freightUsd = lc.cifUsd - lc.fobUsd - lc.insuranceUsd;
  const despachoUsd = Math.max(lc.feesUsd - f.internalTransportUsd, 0);

  const amounts: Array<[ManifestKey, number]> = [
    ["fob", lc.fobUsd],
    ["freight", freightUsd],
    ["insurance", lc.insuranceUsd],
    ["ga", lc.gaUsd],
    ["iva", lc.ivaUsd],
    ["fees", despachoUsd],
    ["transport", f.internalTransportUsd],
  ];

  let cumulative = 0;
  const lines: ManifestLine[] = amounts.map(([key, amountUsd], i) => {
    cumulative += amountUsd;
    return { key, no: String(i + 1).padStart(2, "0"), amountUsd, cumulativeUsd: cumulative };
  });

  const landedBs = lc.landedUsd * f.fxPayMode;
  return {
    lines,
    landedUsd: lc.landedUsd,
    landedBs,
    perUnitBs: f.units > 0 ? landedBs / f.units : 0,
    saleBs: f.units * f.saleMode,
    fxPay: f.fxPayMode,
    units: f.units,
  };
}
