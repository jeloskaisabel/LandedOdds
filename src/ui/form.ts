import { CATEGORIES, fxData, SHIPPING, type Category, type ShippingMode } from "../data";
import { DEFAULT_ROUTE_ID, routeById, routeTransport } from "../data/routes";
import type { Condition } from "../data/legal";
import { shippingModeForFob } from "../engine";

/** Where the per-unit price in China came from, shown as a source tag. */
export type FobSource = "alibaba" | "category" | "assumption";

export interface FormState {
  productText: string;
  /** Short label for the collapsed product line ("Audífonos TWS"). */
  productShort: string;
  /** True once the user picked an example, an Alibaba card or analyzed with AI. */
  productReady: boolean;
  categoryId: string;
  routeId: string;
  units: number;
  fobMin: number;
  fobMode: number;
  fobMax: number;
  fobSource: FobSource;
  freightMin: number;
  freightMode: number;
  freightMax: number;
  /** Inland leg to La Paz (USD per shipment): min / likely / max (route + delay risk). */
  transportMin: number;
  internalTransportUsd: number;
  transportMax: number;
  gaRatePct: number;
  saleMin: number;
  /** 0 = not given yet (picked from Alibaba or missing from the pasted text): no verdict until filled. */
  saleMode: number;
  saleMax: number;
  /** Sale price was read from the user's own text ("de tu texto"). */
  saleFromText: boolean;
  unitsPerMonth: number;
  fxToday: number;
  fxPayMin: number;
  fxPayMode: number;
  fxPayMax: number;
  contrabandPct: number;
  targetPct: number;
  condition: Condition;
  capitalUsd: number;
  weightKg: number;
  /** "auto" derives the mode from order size; the user can force one. */
  shippingMode: ShippingMode | "auto";
  /** Supplier MOQ parsed from the pasted listing (0 = unknown). */
  moq: number;
}

/** Automatic uncertainty around the single numbers the guided flow asks for. */
export const AUTO_FOB_SPREAD = 0.1;
export const AUTO_SALE_DOWN = 0.2;
export const AUTO_SALE_UP = 0.1;

const round2 = (v: number) => Math.round(v * 100) / 100;

export function withAutoFob(f: FormState, mode: number): FormState {
  return {
    ...f,
    fobMode: mode,
    fobMin: round2(mode * (1 - AUTO_FOB_SPREAD)),
    fobMax: round2(mode * (1 + AUTO_FOB_SPREAD)),
  };
}

export function withAutoSale(f: FormState, mode: number): FormState {
  return {
    ...f,
    saleMode: mode,
    saleMin: round2(mode * (1 - AUTO_SALE_DOWN)),
    saleMax: round2(mode * (1 + AUTO_SALE_UP)),
  };
}

function categoryFreight(
  cat: Category,
): Pick<FormState, "freightMin" | "freightMode" | "freightMax"> {
  const [min, mode, max] = cat.freightUsdRange;
  return { freightMin: min, freightMode: mode, freightMax: max };
}

/** Category and route together decide freight, duty, inland transport and delay risk. */
export function applyRoute(f: FormState, cat: Category, routeId: string): FormState {
  const route = routeById(routeId);
  const rt = routeTransport(cat, route);
  return {
    ...f,
    routeId: route.id,
    ...categoryFreight(cat),
    internalTransportUsd: round2(rt.range.mode),
    transportMin: round2(rt.range.min),
    transportMax: round2(rt.range.max),
  };
}

export function applyCategory(f: FormState, cat: Category): FormState {
  return {
    ...applyRoute(f, cat, f.routeId),
    categoryId: cat.id,
    gaRatePct: Math.round(((cat.gaRange[0] + cat.gaRange[1]) / 2) * 100),
  };
}

/** Demo defaults match sample product #1 (bluetooth earbuds). */
/** Freight range always follows the effective shipping mode (courier or category sea). */
export function normalize(f: FormState): FormState {
  const [min, mode, max] = freightRangeFor(f);
  return { ...f, freightMin: min, freightMode: mode, freightMax: max };
}

export function initialForm(): FormState {
  const cat = CATEGORIES[0];
  const route = routeById(DEFAULT_ROUTE_ID);
  const rt = routeTransport(cat, route);
  const base: FormState = {
    productText: "",
    productShort: "",
    productReady: false,
    categoryId: cat.id,
    routeId: route.id,
    units: 200,
    fobMin: 0,
    fobMode: 3.2,
    fobMax: 0,
    fobSource: "assumption",
    ...categoryFreight(cat),
    transportMin: round2(rt.range.min),
    internalTransportUsd: round2(rt.range.mode),
    transportMax: round2(rt.range.max),
    gaRatePct: Math.round(((cat.gaRange[0] + cat.gaRange[1]) / 2) * 100),
    saleMin: 0,
    saleMode: 80,
    saleMax: 0,
    saleFromText: false,
    unitsPerMonth: 40,
    fxToday: fxData.official,
    fxPayMin: fxData.suggestedScenario.min,
    fxPayMode: fxData.suggestedScenario.mode,
    fxPayMax: fxData.suggestedScenario.max,
    contrabandPct: 0,
    targetPct: 30,
    condition: "new",
    capitalUsd: 1000,
    weightKg: 10,
    shippingMode: "auto",
    moq: 0,
  };
  return normalize(withAutoSale(withAutoFob(base, base.fobMode), base.saleMode));
}

/** Short route name for the editable sentence ("Arica", "Ilo o Matarani", "Iquique / ZOFRI"). */
export function shortRouteLabel(routeId: string, lang: "es" | "en"): string {
  return routeById(routeId).label[lang].split(" (")[0];
}

/** Freight range for the effective mode: courier has its own assumed range, sea uses the category. */
export function freightRangeFor(f: FormState): [number, number, number] {
  const cat = CATEGORIES.find((c) => c.id === f.categoryId) ?? CATEGORIES[0];
  const mode = effectiveShippingMode(f);
  return SHIPPING.modes[mode].freightUsdRange ?? cat.freightUsdRange;
}

export function effectiveShippingMode(f: FormState): ShippingMode {
  if (f.shippingMode !== "auto") return f.shippingMode;
  return shippingModeForFob(f.units * f.fobMode, SHIPPING.thresholds);
}
