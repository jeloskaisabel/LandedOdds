import fxJson from "../data/fx.json" with { type: "json" };
import { serverEnv } from "../src/ai/classify.js";

/**
 * GET /api/fx — official USD→BOB rate from AllRatesToday (BCB).
 * Returns { rate, rate_date, stale, source }.
 * Live data is cached 6 h in memory. On missing key or any failure it returns
 * the official rate saved in data/fx.json with its own date and stale: true,
 * so the UI never shows an error for FX.
 */

export const ALLRATES_URL =
  "https://allratestoday.com/api/v1/central-bank/bcbol/latest?source=USD&target=BOB";
const TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FALLBACK_CACHE_TTL_MS = 2 * 60 * 1000;
/** A live rate whose own date is older than this is reported as stale. */
const STALE_AFTER_MS = 72 * 60 * 60 * 1000;

export interface FxResult {
  rate: number;
  /** ISO date YYYY-MM-DD of the rate. */
  rate_date: string;
  stale: boolean;
  source: "bcb" | "fallback";
}

type Json = unknown;

function isRecord(v: Json): v is Record<string, Json> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function normKey(k: string): string {
  return k.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function toNumber(v: Json): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const raw = v.trim();
    // "11,74" uses a decimal comma; "1,174.50" or "1,000" use thousands commas.
    const cleaned = /^-?\d+,\d{1,2}$/.test(raw)
      ? raw.replace(",", ".")
      : raw.replace(/,/g, "");
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toIsoDate(v: Json): string | null {
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return null;
    const ms = v > 1e12 ? v : v > 1e9 ? v * 1000 : null;
    if (!ms) return null;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{4}\/\d{2}\/\d{2}/.test(s)) return s.slice(0, 10).replace(/\//g, "-");
  if (/^\d{10,13}$/.test(s)) return toIsoDate(Number(s));
  const t = Date.parse(s);
  if (Number.isNaN(t)) return null;
  return new Date(t).toISOString().slice(0, 10);
}

const RATE_KEYS: Record<string, number> = {
  rate: 1,
  exchangerate: 1,
  mid: 2,
  midrate: 2,
  conversionrate: 2,
  value: 3,
  price: 3,
  amount: 4,
  buy: 5,
  sell: 6,
};

const DATE_KEYS: Record<string, number> = {
  ratedate: 1,
  date: 2,
  updatedat: 3,
  updated: 3,
  lastupdated: 3,
  lastupdatedat: 3,
  asof: 4,
  timestamp: 5,
  time: 5,
  fetchedat: 6,
  createdat: 6,
};

/**
 * Extract { rate, rate_date } from the upstream payload. AllRatesToday's exact
 * envelope is not documented, so we walk the JSON and accept common key names
 * (rate/exchange_rate/mid/value, or a rates map keyed by "BOB"; date/rate_date/
 * updated_at/timestamp).
 */
export function parseFxPayload(payload: Json, target = "BOB"): { rate: number; rate_date: string | null } | null {
  const rateCandidates: Array<{ priority: number; value: number }> = [];
  const dateCandidates: Array<{ priority: number; value: string }> = [];
  const targetKey = normKey(target);

  const walk = (node: Json, depth: number) => {
    if (depth > 8 || node === null || node === undefined) return;
    if (Array.isArray(node)) {
      for (const item of node.slice(0, 20)) walk(item, depth + 1);
      return;
    }
    if (!isRecord(node)) return;
    for (const [rawKey, val] of Object.entries(node)) {
      const key = normKey(rawKey);
      if (isRecord(val) || Array.isArray(val)) {
        walk(val, depth + 1);
        continue;
      }
      if (key in RATE_KEYS) {
        const n = toNumber(val);
        if (n !== null && n > 0 && n < 1e6) rateCandidates.push({ priority: RATE_KEYS[key], value: n });
      } else if (key === targetKey) {
        const n = toNumber(val);
        if (n !== null && n > 0 && n < 1e6) rateCandidates.push({ priority: 7, value: n });
      }
      if (key in DATE_KEYS) {
        const d = toIsoDate(val);
        if (d) dateCandidates.push({ priority: DATE_KEYS[key], value: d });
      }
    }
  };
  walk(payload, 0);

  if (rateCandidates.length === 0) return null;
  // Prefer the most specific key; if only buy/sell exist, average them.
  rateCandidates.sort((a, b) => a.priority - b.priority);
  const bestPriority = rateCandidates[0].priority;
  let rate = rateCandidates[0].value;
  if (bestPriority >= 5) {
    const buys = rateCandidates.filter((c) => c.priority === 5);
    const sells = rateCandidates.filter((c) => c.priority === 6);
    if (buys.length && sells.length) rate = (buys[0].value + sells[0].value) / 2;
  }
  dateCandidates.sort((a, b) => a.priority - b.priority);
  return {
    rate: Math.round(rate * 10000) / 10000,
    rate_date: dateCandidates[0]?.value ?? null,
  };
}

function fallbackFx(): FxResult {
  const data = fxJson as unknown as { official: number; asOf: string };
  return { rate: data.official, rate_date: data.asOf, stale: true, source: "fallback" };
}

let cache: { value: FxResult; expires: number } | null = null;

/** Exposed for tests. */
export function resetFxCache(): void {
  cache = null;
}

export function isStaleDate(rateDate: string, now = Date.now()): boolean {
  const t = Date.parse(`${rateDate}T00:00:00Z`);
  if (Number.isNaN(t)) return true;
  return now - t > STALE_AFTER_MS;
}

async function fetchLive(): Promise<FxResult> {
  const key = serverEnv("ALLRATES_KEY");
  if (!key) return fallbackFx();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ALLRATES_URL, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) return fallbackFx();
    const parsed = parseFxPayload(await res.json());
    if (!parsed) return fallbackFx();
    const rateDate = parsed.rate_date ?? new Date().toISOString().slice(0, 10);
    return {
      rate: parsed.rate,
      rate_date: rateDate,
      stale: parsed.rate_date ? isStaleDate(parsed.rate_date) : false,
      source: "bcb",
    };
  } catch {
    return fallbackFx();
  } finally {
    clearTimeout(timer);
  }
}

export async function getFx(): Promise<FxResult> {
  const now = Date.now();
  if (cache && cache.expires > now) return cache.value;
  const value = await fetchLive();
  const ttl = value.source === "bcb" ? CACHE_TTL_MS : FALLBACK_CACHE_TTL_MS;
  cache = { value, expires: now + ttl };
  return value;
}

export async function GET(): Promise<Response> {
  const result = await getFx();
  return Response.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
