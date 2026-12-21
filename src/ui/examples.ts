import { CATEGORIES, categoryById } from "../data";
import {
  applyCategory,
  applyRoute,
  normalize,
  withAutoFob,
  withAutoSale,
  type FobSource,
  type FormState,
} from "./form";

export type ExampleKey = "earbuds" | "courier" | "apparel";

export interface ExampleSpec {
  key: ExampleKey;
  productText: string;
  /** Short name shown on the collapsed product line. */
  productShort: string;
  categoryId: string;
  routeId: string;
  units: number;
  fob: number;
  sale: number;
  capitalUsd: number;
  moq: number;
  unitsPerMonth: number;
  fobSource: FobSource;
}

/**
 * One-click demo examples.
 * - earbuds: the real listing saved in docs/demo/earbuds.txt (SHINECON TWS):
 *   1.000 units at $us 2,25 (tier 1.000–4.999), sea consolidated, sale Bs 45.
 *   Arrival (today + 45 days) is after 31/12/2026, so the 0% DS 5518 benefit
 *   expires before arrival and the demo shows both scenarios.
 * - courier: a small 200-unit order (FOB $us 640 ≤ $us 1.000) goes by express
 *   courier/air and arrives before the benefit expires.
 */
export const EXAMPLE_SPECS: Record<ExampleKey, ExampleSpec> = {
  earbuds: {
    key: "earbuds",
    productText: "Auriculares inalámbricos TWS Bluetooth 5.3 SHINECON (Alibaba)",
    productShort: "Audífonos TWS",
    categoryId: "electronics_small",
    routeId: "arica",
    units: 1000,
    fob: 2.25,
    sale: 45,
    capitalUsd: 4000,
    moq: 1000,
    unitsPerMonth: 250,
    fobSource: "alibaba",
  },
  courier: {
    key: "courier",
    productText: "Audífonos bluetooth TWS, pedido chico por courier",
    productShort: "Audífonos bluetooth TWS",
    categoryId: "electronics_small",
    routeId: "arica",
    units: 200,
    fob: 3.2,
    sale: 80,
    capitalUsd: 1000,
    moq: 1,
    unitsPerMonth: 40,
    fobSource: "alibaba",
  },
  apparel: {
    key: "apparel",
    productText: "Poleras de algodón, 300 unidades",
    productShort: "Poleras de algodón",
    categoryId: "apparel",
    routeId: "arica",
    units: 300,
    fob: 4.5,
    sale: 180,
    capitalUsd: 2000,
    moq: 100,
    unitsPerMonth: 60,
    fobSource: "category",
  },
};

export const EXAMPLE_ORDER: ExampleKey[] = ["earbuds", "courier", "apparel"];

/** Build a complete, editable form from an example chip on top of the current form. */
export function exampleForm(base: FormState, key: ExampleKey): FormState {
  const spec = EXAMPLE_SPECS[key];
  const cat = categoryById(spec.categoryId) ?? CATEGORIES[0];
  let f = applyCategory({ ...base, routeId: spec.routeId }, cat);
  f = applyRoute(f, cat, spec.routeId);
  f = withAutoFob(f, spec.fob);
  f = withAutoSale(f, spec.sale);
  f = {
    ...f,
    productText: spec.productText,
    productShort: spec.productShort,
    productReady: true,
    units: spec.units,
    capitalUsd: spec.capitalUsd,
    moq: spec.moq,
    unitsPerMonth: spec.unitsPerMonth,
    fobSource: spec.fobSource,
    saleFromText: false,
    condition: "new",
    shippingMode: "auto",
  };
  return normalize(f);
}
