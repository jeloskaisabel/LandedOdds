import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, getFx, isStaleDate, parseFxPayload, resetFxCache } from "./fx.js";
import fxJson from "../data/fx.json" with { type: "json" };

const savedEnv = process.env.ALLRATES_KEY;

beforeEach(() => {
  resetFxCache();
  delete process.env.ALLRATES_KEY;
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (savedEnv === undefined) delete process.env.ALLRATES_KEY;
  else process.env.ALLRATES_KEY = savedEnv;
});

describe("parseFxPayload", () => {
  it("reads a flat { rate, rate_date } payload", () => {
    expect(parseFxPayload({ rate: 11.74, rate_date: "2026-12-20" })).toEqual({
      rate: 11.74,
      rate_date: "2026-12-20",
    });
  });

  it("reads nested envelopes with string numbers and ISO timestamps", () => {
    expect(
      parseFxPayload({ data: { exchange_rate: "11,74", updated_at: "2026-12-20T14:05:00Z" } }),
    ).toEqual({ rate: 11.74, rate_date: "2026-12-20" });
  });

  it("reads a rates map keyed by target currency", () => {
    expect(parseFxPayload({ base: "USD", rates: { BOB: 11.74 }, timestamp: 1797000000 })).toEqual({
      rate: 11.74,
      rate_date: new Date(1797000000 * 1000).toISOString().slice(0, 10),
    });
  });

  it("averages buy/sell when there is no mid rate", () => {
    expect(parseFxPayload({ buy: 11.7, sell: 11.8 })).toEqual({ rate: 11.75, rate_date: null });
  });

  it("returns null when no rate is present", () => {
    expect(parseFxPayload({ status: 200, message: "ok" })).toBeNull();
    expect(parseFxPayload("not json")).toBeNull();
  });
});

describe("getFx / GET", () => {
  it("falls back to data/fx.json with its date and stale: true when the key is missing", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body).toEqual({
      rate: fxJson.official,
      rate_date: fxJson.asOf,
      stale: true,
      source: "fallback",
    });
  });

  it("fetches live data once and caches it for 6 h", async () => {
    process.env.ALLRATES_KEY = "test-allrates-key";
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ rate: 11.74, date: new Date().toISOString().slice(0, 10) }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = await getFx();
    const second = await getFx();
    expect(first.rate).toBe(11.74);
    expect(first.stale).toBe(false);
    expect(first.source).toBe("bcb");
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-allrates-key");
  });

  it("falls back on upstream error or timeout without throwing", async () => {
    process.env.ALLRATES_KEY = "test-allrates-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("unauthorized", { status: 401 })),
    );
    const body = (await (await GET()).json()) as any;
    expect(body.stale).toBe(true);
    expect(body.source).toBe("fallback");
    expect(body.rate).toBe(fxJson.official);

    resetFxCache();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    const body2 = (await (await GET()).json()) as any;
    expect(body2.stale).toBe(true);
    expect(body2.rate).toBe(fxJson.official);
  });

  it("marks a live rate older than 72 h as stale", () => {
    expect(isStaleDate("2020-01-01")).toBe(true);
    expect(isStaleDate(new Date().toISOString().slice(0, 10))).toBe(false);
  });
});
