import categoriesJson from "../../data/categories.json" with { type: "json" };
import fxJson from "../../data/fx.json" with { type: "json" };
import legalJson from "../../data/legal.json" with { type: "json" };
import shippingJson from "../../data/shipping.json" with { type: "json" };

export type Tri = { min: number; mode: number; max: number };

/** Temporary 0% GA benefit (DS 5518 / DS 5516) valid until validUntil. */
export type GaBenefit = {
  gaRate: number;
  decree: string;
  validUntil: string;
  covers: string;
  afterExpiry?: string;
  source: string;
};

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
  gaBenefit?: GaBenefit;
};

export type LegalData = {
  taxes: { iva: { rate: number; base: string; note: string }; ice: { note: string; verify: boolean } };
  benefits2026: Array<{
    decree: string;
    gaRate: number;
    validFrom: string;
    validUntil: string;
    scope: string;
    source: string;
  }>;
  prohibited: Array<{ item: string; rule: string; source: string }>;
  priorAuthorization: Array<{ item: string; authority: string; verify: boolean }>;
  generalRegime2026: {
    decree: string;
    validFrom: string;
    validUntil: string;
    gaCutPoints: number;
    rule: string;
    gaBase: { freightShare: number; insuranceShare: number; rule: string };
    source: string;
  };
  courier: {
    maxFobUsdPerShipment: number;
    maxKg: number;
    mode: string;
    declarant: string;
    above: string;
    source: string;
    nonHabitualAnnualCapUsd: number;
    annualCapNote: string;
    annualCapVerify: boolean;
  };
};

export type ShippingMode = "courier" | "consolidated" | "container";

export type ShippingModeSpec = {
  es: string;
  en: string;
  transitDays: number;
  transitDaysRange: [number, number];
  freightUsdRange?: [number, number, number];
  feesPctOfFobRange: [number, number];
  feesPctOfFobMode: number;
};

export type ShippingData = {
  thresholds: { courierMaxUsd: number; containerFromUsd: number };
  modes: Record<ShippingMode, ShippingModeSpec>;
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
export const LEGAL = legalJson as unknown as LegalData;
export const SHIPPING = shippingJson as unknown as ShippingData;

/** DS 5646 (2026 general regime): GA cut in percentage points and reduced GA base shares. */
export const GA_CUT_POINTS = LEGAL.generalRegime2026.gaCutPoints / 100;
export const GA_BASE_FREIGHT_SHARE = LEGAL.generalRegime2026.gaBase.freightShare;
export const GA_BASE_INSURANCE_SHARE = LEGAL.generalRegime2026.gaBase.insuranceShare;

export const CATEGORIES = categoriesData.categories;
export const IVA_RATE = categoriesData.ivaRate;
export const DEFAULT_INSURANCE_PCT_OF_FOB = categoriesData.defaults.insurancePctOfFob;
export const DEFAULT_FEES_PCT_OF_FOB_RANGE = categoriesData.defaults.feesPctOfFobRange;

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}
