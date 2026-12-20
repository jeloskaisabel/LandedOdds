import fixtureJson from "../docs/demo/alibaba-earbuds.json" with { type: "json" };
import { serverEnv } from "../src/ai/classify.js";

/**
 * GET /api/alibaba?q=<query> — top 5 Alibaba listings via SearchAPI.io.
 * The API key stays on the server. When the key is missing, rate-limited,
 * out of trial credits, or the upstream fails, it serves the saved fixture
 * docs/demo/alibaba-earbuds.json (clearly marked source: "fixture").
 * No key or credential ever appears in a response or error.
 */

export const SEARCHAPI_URL = "https://www.searchapi.io/api/v1/search";
const TIMEOUT_MS = 8000;
const MIN_QUERY_LEN = 2;
const MAX_QUERY_LEN = 120;
const MAX_RESULTS = 5;
const LIVE_CACHE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

export interface PriceTier {
  min_qty: number | null;
  max_qty: number | null;
  price_usd: number | null;
  text: string;
}

export interface AlibabaSupplier {
  name: string;
  country: string;
  years: number | null;
  verified: boolean;
}

export interface AlibabaProduct {
  title: string;
  image: string;
  price_tiers: PriceTier[];
  minimum_order: number | null;
  unit: string;
  supplier: AlibabaSupplier;
}

export interface AlibabaResponse {
  query: string;
  products: AlibabaProduct[];
  source: "live" | "fixture";
  stale: boolean;
  note?: string;
  reason?: "no-key" | "rate-limited" | "error";
}

type Json = unknown;

function isRecord(v: Json): v is Record<string, Json> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function str(v: Json): string {
  if (typeof v === "string") return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return "";
}

function firstString(...values: Json[]): string {
  for (const v of values) {
    const s = str(v);
    if (s) return s;
  }
  return "";
}

function firstNumber(...values: Json[]): number | null {
  for (const v of values) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const m = v.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
      if (m) {
        const n = Number(m[0]);
        if (Number.isFinite(n)) return n;
      }
    }
  }
  return null;
}

function parseBool(v: Json): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v > 0;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "true" || s === "yes" || s === "1" || s === "verified";
  }
  return false;
}

function cleanImage(v: Json): string {
  if (Array.isArray(v)) return cleanImage(v[0]);
  if (isRecord(v)) return cleanImage(v.url ?? v.src ?? v.image ?? v.image_url);
  const s = str(v);
  if (/^(https?:\/\/|data:image\/|\/)/i.test(s)) return s;
  return "";
}

function parseUsd(v: Json): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) return v;
  if (typeof v !== "string") return null;
  const s = v.replace(/,/g, "");
  const m =
    s.match(/(?:US\s*\$|USD|\$)\s*(\d+(?:\.\d+)?)/i) ||
    s.match(/(\d+(?:\.\d+)?)\s*(?:USD|US\$)/i) ||
    s.match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseRange(text: string): { min: number | null; max: number | null } {
  const s = text.replace(/,/g, "");
  let m = s.match(/(\d+)\s*(?:-|–|—|~|to)\s*(\d+)/i);
  if (m) return { min: Number(m[1]), max: Number(m[2]) };
  m = s.match(/(?:≥|>=|>|\+)\s*(\d+)/) || s.match(/(\d+)\s*\+/);
  if (m) return { min: Number(m[1]), max: null };
  return { min: null, max: null };
}

function tierFromString(raw: string): PriceTier | null {
  const text = raw.trim();
  if (!text) return null;
  const range = parseRange(text);
  const price = parseUsd(text);
  if (price === null && range.min === null && range.max === null) return null;
  return { min_qty: range.min, max_qty: range.max, price_usd: price, text };
}

function tierFromObject(obj: Record<string, Json>): PriceTier | null {
  const min = firstNumber(
    obj.min_quantity,
    obj.min_qty,
    obj.minQuantity,
    obj.min_qty_value,
    obj.min,
    obj.from,
    obj.start_quantity,
    obj.quantity_min,
  );
  const max = firstNumber(
    obj.max_quantity,
    obj.max_qty,
    obj.maxQuantity,
    obj.max,
    obj.to,
    obj.end_quantity,
    obj.quantity_max,
  );
  const price = parseUsd(
    obj.price_usd ?? obj.price_value ?? obj.unit_price ?? obj.price ?? obj.value ?? obj.amount ?? obj.price_text,
  );
  const text = firstString(obj.text, obj.label, obj.price_text, obj.price, obj.range) || buildTierText(min, max, price);
  if (price === null && min === null && max === null) return null;
  return { min_qty: min, max_qty: max, price_usd: price, text };
}

function buildTierText(min: number | null, max: number | null, price: number | null): string {
  const qty =
    min !== null && max !== null
      ? `${min}-${max}`
      : min !== null
        ? `≥${min}`
        : max !== null
          ? `≤${max}`
          : "";
  const p = price !== null ? `USD ${price.toFixed(2)}` : "";
  return [qty, p].filter(Boolean).join(" · ");
}

function parsePriceTiers(raw: Json): PriceTier[] {
  if (raw === null || raw === undefined) return [];
  if (Array.isArray(raw)) {
    const out: PriceTier[] = [];
    for (const item of raw) {
      const tier = isRecord(item) ? tierFromObject(item) : typeof item === "string" ? tierFromString(item) : null;
      if (tier) out.push(tier);
    }
    return out;
  }
  if (isRecord(raw)) {
    const tier = tierFromObject(raw);
    return tier ? [tier] : [];
  }
  if (typeof raw === "string") {
    return raw
      .split(/\n|;|\|/)
      .map(tierFromString)
      .filter((t): t is PriceTier => t !== null);
  }
  return [];
}

function parseMinimumOrder(raw: Json): { qty: number | null; unit: string } {
  if (isRecord(raw)) {
    return {
      qty: firstNumber(raw.quantity, raw.value, raw.min, raw.qty, raw.minimum_order, raw.amount),
      unit: firstString(raw.unit, raw.unit_name, raw.order_unit).toLowerCase(),
    };
  }
  if (typeof raw === "number" && Number.isFinite(raw)) return { qty: raw, unit: "" };
  const s = str(raw);
  if (!s) return { qty: null, unit: "" };
  const qty = firstNumber(s);
  const unitMatch = s.replace(/,/g, "").match(/\d+\s*([A-Za-záéíóúñ]+)/);
  return { qty, unit: unitMatch ? unitMatch[1].toLowerCase() : "" };
}

function parseYears(v: Json): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const m = v.match(/(\d+)/);
    if (m) return Number(m[1]);
  }
  return null;
}

function normalizeSupplier(raw: Record<string, Json>): AlibabaSupplier {
  const nested = isRecord(raw.supplier)
    ? raw.supplier
    : isRecord(raw.supplier_info)
      ? raw.supplier_info
      : isRecord(raw.seller)
        ? raw.seller
        : {};
  const name = firstString(
    nested.name,
    nested.company_name,
    nested.companyName,
    raw.supplier_name,
    raw.seller_name,
    raw.company,
    raw.company_name,
  );
  const countryRaw = nested.country ?? nested.country_code ?? nested.location ?? raw.supplier_country ?? raw.country;
  const country = isRecord(countryRaw)
    ? firstString(countryRaw.code, countryRaw.iso_code, countryRaw.name)
    : str(countryRaw);
  const years = parseYears(
    nested.years ??
      nested.years_in_business ??
      nested.business_years ??
      nested.years_text ??
      nested.supplier_years ??
      raw.supplier_years ??
      raw.years,
  );
  const verified = parseBool(
    nested.verified ??
      nested.is_verified ??
      nested.verified_supplier ??
      nested.verifiedSupplier ??
      raw.verified_supplier ??
      raw.is_verified ??
      raw.verified,
  );
  return { name, country, years, verified };
}

export function normalizeProduct(raw: Json): AlibabaProduct | null {
  if (!isRecord(raw)) return null;
  const title = firstString(raw.title, raw.name, raw.product_title, raw.product_name);
  if (!title) return null;
  const image = cleanImage(raw.image ?? raw.image_url ?? raw.imageUrl ?? raw.thumbnail ?? raw.thumb ?? raw.main_image ?? raw.photo ?? raw.images);
  const tiers = parsePriceTiers(
    raw.price_tiers ?? raw.priceTiers ?? raw.pricing ?? raw.price_ranges ?? raw.price_range ?? raw.tiers ?? raw.prices,
  );
  const minRaw =
    raw.minimum_order ?? raw.moq ?? raw.min_order ?? raw.min_order_quantity ?? raw.minimum_order_quantity ?? raw.minOrder ?? raw.order_min;
  const minOrder = parseMinimumOrder(minRaw);
  const unit =
    firstString(raw.unit, raw.order_unit, raw.moq_unit).toLowerCase() || minOrder.unit || "";
  if (tiers.length === 0 && raw.price !== undefined) {
    const price = parseUsd(raw.price);
    if (price !== null) {
      tiers.push({
        min_qty: minOrder.qty,
        max_qty: null,
        price_usd: price,
        text: firstString(raw.price),
      });
    }
  }
  return {
    title,
    image,
    price_tiers: tiers,
    minimum_order: minOrder.qty,
    unit,
    supplier: normalizeSupplier(raw),
  };
}

function findResultsArray(data: Json): Json[] {
  if (Array.isArray(data)) return data;
  if (!isRecord(data)) return [];
  const directKeys = ["organic_results", "results", "products", "items", "product_results", "search_results"];
  for (const k of directKeys) {
    if (Array.isArray(data[k])) return data[k] as Json[];
  }
  for (const k of ["data", "response", "result", "search_result"]) {
    const nested = data[k];
    if (nested !== undefined) {
      const found = findResultsArray(nested);
      if (found.length) return found;
    }
  }
  return [];
}

export function parseAlibabaPayload(data: Json): AlibabaProduct[] {
  const list = findResultsArray(data);
  const out: AlibabaProduct[] = [];
  for (const item of list) {
    const product = normalizeProduct(item);
    if (product) out.push(product);
    if (out.length >= MAX_RESULTS) break;
  }
  return out;
}

function fixtureResponse(query: string, reason: AlibabaResponse["reason"]): AlibabaResponse {
  const products = parseAlibabaPayload(fixtureJson);
  return {
    query,
    products,
    source: "fixture",
    stale: true,
    reason,
    note: "Resultados de ejemplo guardados (fixture local). La búsqueda en vivo de Alibaba no está disponible ahora.",
  };
}

export function cleanQuery(raw: string | null): string | null {
  if (raw === null) return null;
  const q = raw.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LEN);
  if (q.length < MIN_QUERY_LEN) return null;
  return q;
}

let cache = new Map<string, { products: AlibabaProduct[]; expires: number }>();

/** Exposed for tests. */
export function resetAlibabaCache(): void {
  cache = new Map();
}

function cacheGet(query: string, now: number): AlibabaProduct[] | null {
  const hit = cache.get(query.toLowerCase());
  if (!hit) return null;
  if (hit.expires <= now) {
    cache.delete(query.toLowerCase());
    return null;
  }
  return hit.products;
}

function cacheSet(query: string, products: AlibabaProduct[], now: number): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(query.toLowerCase(), { products, expires: now + LIVE_CACHE_TTL_MS });
}

export async function searchAlibaba(query: string): Promise<AlibabaResponse> {
  const now = Date.now();
  const key = serverEnv("SEARCHAPI_KEY");
  if (!key) return fixtureResponse(query, "no-key");

  const cached = cacheGet(query, now);
  if (cached) return { query, products: cached, source: "live", stale: false };

  const url = new URL(SEARCHAPI_URL);
  url.searchParams.set("engine", "alibaba_search");
  url.searchParams.set("q", query);
  url.searchParams.set("api_key", key);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) {
      const reason: AlibabaResponse["reason"] = res.status === 429 || res.status === 402 ? "rate-limited" : "error";
      return fixtureResponse(query, reason);
    }
    const data = (await res.json()) as Json;
    if (isRecord(data) && typeof data.error === "string") {
      const msg = data.error.toLowerCase();
      const reason: AlibabaResponse["reason"] = /rate|limit|quota|credit|trial/.test(msg) ? "rate-limited" : "error";
      return fixtureResponse(query, reason);
    }
    const products = parseAlibabaPayload(data);
    cacheSet(query, products, now);
    return { query, products, source: "live", stale: false };
  } catch {
    return fixtureResponse(query, "error");
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: Request): Promise<Response> {
  let rawQuery: string | null = null;
  try {
    rawQuery = new URL(req.url).searchParams.get("q");
  } catch {
    rawQuery = null;
  }
  const query = cleanQuery(rawQuery);
  if (!query) {
    return Response.json(
      { error: "invalid-query", message: "Escribe al menos 2 caracteres para buscar." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  const result = await searchAlibaba(query);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
