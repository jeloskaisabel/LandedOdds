import { fxData } from "../data";

/** Response contract of GET /api/fx. */
export interface FxRate {
  rate: number;
  /** ISO date (YYYY-MM-DD) the official rate was published. */
  rate_date: string;
  /** True when the server fell back to data/fx.json. */
  stale: boolean;
}

/** Offline fallback: the official BCB rate saved in data/fx.json. */
export const FX_FALLBACK: FxRate = {
  rate: fxData.official,
  rate_date: fxData.asOf,
  stale: true,
};

const FX_TIMEOUT_MS = 8000;

function parseFx(data: unknown): FxRate | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const rate = typeof d.rate === "number" ? d.rate : Number(d.rate);
  const date = typeof d.rate_date === "string" ? d.rate_date : "";
  if (!Number.isFinite(rate) || rate <= 0 || !date) return null;
  return { rate, rate_date: date, stale: d.stale === true };
}

/**
 * Read the official BCB rate from our own serverless function. Never throws:
 * any network error, timeout or malformed body resolves to the saved fallback,
 * so the header always shows a dated rate.
 */
export async function fetchFx(timeoutMs = FX_TIMEOUT_MS): Promise<FxRate> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("/api/fx", {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) return FX_FALLBACK;
    const parsed = parseFx(await res.json());
    return parsed ?? FX_FALLBACK;
  } catch {
    return FX_FALLBACK;
  } finally {
    clearTimeout(timer);
  }
}
