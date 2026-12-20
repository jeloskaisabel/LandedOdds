/**
 * Client helper for GET /api/alibaba?q=<query>.
 * Enforces at most one Alibaba search every 3 s per browser and caches
 * identical queries for the session (the SearchAPI trial has 100 requests).
 * The API key lives only on the server; nothing here references it.
 */

export interface AlibabaSupplier {
  name: string;
  country: string;
  years: number;
  verified: boolean;
}

export interface AlibabaCard {
  title: string;
  image: string;
  /** Unit prices found in the listing's tiers, in USD. */
  price_tiers: number[];
  minimum_order: number;
  unit: string;
  supplier: AlibabaSupplier;
}

export interface AlibabaSearchResult {
  cards: AlibabaCard[];
  /** True when the server answered from its saved fixture. */
  offline: boolean;
  /** True when the answer came from the session cache (no request made). */
  cached: boolean;
}

export type AlibabaErrorKind = "aborted" | "timeout" | "rate" | "http" | "parse";

export class AlibabaError extends Error {
  readonly kind: AlibabaErrorKind;
  constructor(kind: AlibabaErrorKind, message: string) {
    super(message);
    this.name = "AlibabaError";
    this.kind = kind;
  }
}

export const ALIBABA_MIN_QUERY = 3;
export const ALIBABA_DEBOUNCE_MS = 600;
export const ALIBABA_MIN_INTERVAL_MS = 3000;
export const ALIBABA_TIMEOUT_MS = 8000;
const CACHE_KEY = "landedodds.alibaba.cache.v1";
const MAX_CACHE_ENTRIES = 30;

const memoryCache = new Map<string, AlibabaSearchResult>();
let lastRequestAt = 0;

function normalizeQuery(q: string): string {
  return q.trim().replace(/\s+/g, " ").toLowerCase();
}

function readSessionCache(q: string): AlibabaSearchResult | null {
  if (memoryCache.has(q)) return memoryCache.get(q)!;
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entries = JSON.parse(raw) as Array<[string, AlibabaSearchResult]>;
    if (!Array.isArray(entries)) return null;
    const hit = entries.find(([key]) => key === q);
    if (!hit) return null;
    memoryCache.set(q, hit[1]);
    return hit[1];
  } catch {
    return null;
  }
}

function writeSessionCache(q: string, result: AlibabaSearchResult): void {
  memoryCache.set(q, result);
  if (typeof sessionStorage === "undefined") return;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Array<[string, AlibabaSearchResult]>) : [];
    const entries = Array.isArray(parsed) ? parsed.filter((e) => Array.isArray(e) && e[0] !== q) : [];
    entries.push([q, result]);
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(entries.slice(-MAX_CACHE_ENTRIES)));
  } catch {
    // Storage full or blocked: the in-memory cache still works.
  }
}

function parseNumber(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  // "2,25" → 2.25 (decimal comma); "1,000" → 1000 (thousands separator).
  const cleaned = /^\d+,\d{1,2}$/.test(s) ? s.replace(",", ".") : s.replace(/,/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function extractPrices(v: unknown, depth = 0): number[] {
  if (depth > 4 || v === null || v === undefined) return [];
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? [v] : [];
  if (typeof v === "string") {
    const withCurrency = [...v.matchAll(/(?:US\s*\$|USD|\$)\s*(\d+(?:[.,]\d+)?)/gi)]
      .map((m) => parseNumber(m[1]))
      .filter((n): n is number => n !== null);
    if (withCurrency.length > 0) return withCurrency;
    return [...v.matchAll(/\d+(?:[.,]\d+)?/g)]
      .map((m) => parseNumber(m[0]))
      .filter((n): n is number => n !== null);
  }
  if (Array.isArray(v)) return v.flatMap((item) => extractPrices(item, depth + 1));
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    const keys = [
      "price_usd",
      "price_value",
      "unit_price",
      "price",
      "prices",
      "min",
      "max",
      "min_price",
      "max_price",
      "price_min",
      "price_max",
      "value",
      "amount",
    ];
    const out: number[] = [];
    for (const k of keys) if (k in o) out.push(...extractPrices(o[k], depth + 1));
    if (out.length === 0) {
      // Skip quantity/order fields so MOQ numbers are never read as prices.
      for (const [k, val] of Object.entries(o)) {
        if (/qty|quantity|order|moq/i.test(k)) continue;
        out.push(...extractPrices(val, depth + 1));
      }
    }
    return out;
  }
  return [];
}

/** Min and max USD unit price from a card's tiers, or null when none were read. */
export function priceRange(card: AlibabaCard): { min: number; max: number } | null {
  if (card.price_tiers.length === 0) return null;
  const min = Math.min(...card.price_tiers);
  const max = Math.max(...card.price_tiers);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= 0) return null;
  return { min, max };
}

function parseOrder(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  if (typeof v === "string") {
    const m = /(\d[\d.,]*)/.exec(v);
    if (!m) return 0;
    const token = m[1].replace(/[.,]+$/, "");
    const n = parseNumber(token);
    return n ? Math.floor(n) : 0;
  }
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["quantity", "value", "min", "minimum", "amount"]) {
      if (k in o) {
        const n = parseOrder(o[k]);
        if (n > 0) return n;
      }
    }
  }
  return 0;
}

function parseYears(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0;
  if (typeof v === "string") {
    const m = /(\d+)/.exec(v);
    return m ? Number(m[1]) : 0;
  }
  return 0;
}

function parseSupplier(raw: unknown, card: Record<string, unknown>): AlibabaSupplier {
  const src =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : { name: typeof raw === "string" ? raw : undefined };
  const pick = (keys: string[]): unknown => {
    for (const k of keys) {
      if (src[k] !== undefined && src[k] !== null && src[k] !== "") return src[k];
      if (card[k] !== undefined && card[k] !== null && card[k] !== "") return card[k];
    }
    return undefined;
  };
  const name = pick(["name", "supplier_name", "company", "company_name"]);
  const country = pick(["country", "supplier_country", "location"]);
  const verifiedRaw = pick(["verified", "is_verified", "supplier_verified"]);
  return {
    name: typeof name === "string" ? name.trim() : "",
    country: typeof country === "string" ? country.trim() : "",
    years: parseYears(pick(["years", "supplier_years", "years_in_business"])),
    verified: verifiedRaw === true || /^(true|yes|verified|1)$/i.test(String(verifiedRaw ?? "")),
  };
}

function parseCard(raw: unknown): AlibabaCard | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  const title = typeof c.title === "string" ? c.title.trim() : "";
  if (!title) return null;
  const tiers = extractPrices(c.price_tiers ?? c.price ?? c.prices);
  const unitRaw = c.unit ?? c.price_unit;
  return {
    title,
    image: typeof c.image === "string" ? c.image : typeof c.image_url === "string" ? c.image_url : "",
    price_tiers: tiers,
    minimum_order: parseOrder(c.minimum_order ?? c.moq ?? c.min_order),
    unit: typeof unitRaw === "string" ? unitRaw : "",
    supplier: parseSupplier(c.supplier, c),
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const o = data as Record<string, unknown>;
  for (const key of ["cards", "results", "products", "items", "organic_results", "data"]) {
    const v = o[key];
    if (Array.isArray(v)) return v;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const nested = extractList(v);
      if (nested.length > 0) return nested;
    }
  }
  return [];
}

function isOffline(data: unknown): boolean {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const o = data as Record<string, unknown>;
  const source = typeof o.source === "string" ? o.source.toLowerCase() : "";
  return o.stale === true || o.fallback === true || /fallback|offline|fixture|saved/.test(source);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AlibabaError("aborted", "Aborted"));
      return;
    }
    let id: ReturnType<typeof setTimeout> | undefined;
    const onAbort = () => {
      globalThis.clearTimeout(id);
      reject(new AlibabaError("aborted", "Aborted"));
    };
    id = globalThis.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** Milliseconds until the next Alibaba request is allowed (0 = now). */
export function cooldownRemainingMs(): number {
  return Math.max(0, lastRequestAt + ALIBABA_MIN_INTERVAL_MS - Date.now());
}

export async function searchAlibaba(
  query: string,
  opts: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<AlibabaSearchResult> {
  const q = normalizeQuery(query);
  if (q.length < ALIBABA_MIN_QUERY) {
    return { cards: [], offline: false, cached: false };
  }
  const hit = readSessionCache(q);
  if (hit) return { ...hit, cached: true };

  const { signal } = opts;
  const timeoutMs = opts.timeoutMs ?? ALIBABA_TIMEOUT_MS;

  // Space requests: at most one Alibaba search every 3 s per browser.
  for (;;) {
    const wait = lastRequestAt + ALIBABA_MIN_INTERVAL_MS - Date.now();
    if (wait <= 0) break;
    await sleep(wait, signal);
  }
  if (signal?.aborted) throw new AlibabaError("aborted", "Aborted");
  lastRequestAt = Date.now();

  const controller = new AbortController();
  let timedOut = false;
  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener("abort", onExternalAbort, { once: true });

  try {
    const res = await fetch(`/api/alibaba?q=${encodeURIComponent(q)}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (res.status === 429) throw new AlibabaError("rate", "Too many searches");
    if (!res.ok) throw new AlibabaError("http", `Alibaba search failed (${res.status})`);
    let data: unknown;
    try {
      data = await res.json();
    } catch {
      throw new AlibabaError("parse", "Invalid response");
    }
    const cards = extractList(data)
      .map(parseCard)
      .filter((c): c is AlibabaCard => c !== null)
      .slice(0, 5);
    const result: AlibabaSearchResult = {
      cards,
      offline: isOffline(data),
      cached: false,
    };
    writeSessionCache(q, result);
    return result;
  } catch (err) {
    if (err instanceof AlibabaError) throw err;
    if (timedOut) throw new AlibabaError("timeout", "Alibaba search timed out");
    if (signal?.aborted) throw new AlibabaError("aborted", "Aborted");
    throw new AlibabaError("http", "Alibaba search failed");
  } finally {
    globalThis.clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}
