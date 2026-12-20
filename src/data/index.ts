import categoriesJson from "../../data/categories.json";
import fxJson from "../../data/fx.json";

export type Tri = { min: number; mode: number; max: number };

export type Category = {
  id: string;
  es: string;
  en: string;
  gaRange: [number, number];
  transport: "air_or_courier" | "sea_consolidated" | "sea_container";
  contrabandRisk: "low" | "medium" | "high";
  /** International freight China→Chile per shipment (min/mode/max), editable assumption. */
  freightUsdRange: [number, number, number];
  /** Inland leg Chilean port → La Paz/El Alto per shipment, editable assumption. */
  internalTransportUsd: number;
  assumption: boolean;
};

export type CategoriesData = {
  _source: string;
  ivaRate: number;
  defaults: { insurancePctOfFob: number; feesPctOfFobRange: [number, number] };
  categories: Category[];
};

export type FxData = {
  asOf: string;
  official: number;
  parallel: { buy: number; sell: number };
  suggestedScenario: Tri;
};

export const categoriesData = categoriesJson as unknown as CategoriesData;
export const fxData = fxJson as unknown as FxData;

export const CATEGORIES = categoriesData.categories;
export const IVA_RATE = categoriesData.ivaRate;
export const DEFAULT_INSURANCE_PCT_OF_FOB = categoriesData.defaults.insurancePctOfFob;
export const DEFAULT_FEES_PCT_OF_FOB_RANGE = categoriesData.defaults.feesPctOfFobRange;

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}
