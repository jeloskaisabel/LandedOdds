import routesJson from "../../data/routes.json" with { type: "json" };
import type { Category } from "./index.js";
import type { Tri } from "./index.js";

export type Route = {
  id: string;
  label: { es: string; en: string };
  roadKmToLaPaz: number | null;
  inlandFactor: number;
  delayDays: Tri;
  facts: string;
  sources: string[];
};

export type RoutesData = {
  _note: string;
  default: string;
  routes: Route[];
  demurrage: { usdPerContainerPerDay: number; freeDays: number; source: string };
};

export const routesData = routesJson as unknown as RoutesData;
export const ROUTES = routesData.routes;
export const DEFAULT_ROUTE_ID = routesData.default;
export const DEMURRAGE = routesData.demurrage;

/**
 * Assumption (not sourced): storage and custody cost of a consolidated
 * (non-container) shipment for each day of border or port delay.
 */
export const CONSOLIDATED_DELAY_USD_PER_DAY = 5;

export interface RouteTransport {
  /** Triangular inland cost (USD per shipment) = scaled base + delay cost. */
  range: Tri;
  /** Cost of one extra delay day used for this category, in USD. */
  perDayUsd: number;
  /** Free days before demurrage starts (containers only). */
  freeDays: number;
  container: boolean;
  baseUsd: number;
}

export function routeById(id: string): Route {
  return ROUTES.find((r) => r.id === id) ?? ROUTES[0];
}

/**
 * Route → engine inputs mapping (kept in src/data so the engine stays pure).
 * - inlandFactor scales the category's inland transport to La Paz.
 * - Delay risk: containers pay demurrage per day after the free days; all
 *   other cargo adds an assumed per-day cost. Both are editable in the UI.
 */
export function routeTransport(cat: Category, route: Route): RouteTransport {
  const baseUsd = cat.internalTransportUsd * route.inlandFactor;
  const container = cat.transport === "sea_container";
  if (container) {
    const perDayUsd = DEMURRAGE.usdPerContainerPerDay;
    const freeDays = DEMURRAGE.freeDays;
    const cost = (days: number) => Math.max(0, days - freeDays) * perDayUsd;
    return {
      range: {
        min: baseUsd + cost(route.delayDays.min),
        mode: baseUsd + cost(route.delayDays.mode),
        max: baseUsd + cost(route.delayDays.max),
      },
      perDayUsd,
      freeDays,
      container: true,
      baseUsd,
    };
  }
  const perDayUsd = CONSOLIDATED_DELAY_USD_PER_DAY;
  return {
    range: {
      min: baseUsd + route.delayDays.min * perDayUsd,
      mode: baseUsd + route.delayDays.mode * perDayUsd,
      max: baseUsd + route.delayDays.max * perDayUsd,
    },
    perDayUsd,
    freeDays: 0,
    container: false,
    baseUsd,
  };
}
