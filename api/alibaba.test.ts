import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanQuery,
  GET,
  parseAlibabaPayload,
  resetAlibabaCache,
  searchAlibaba,
} from "./alibaba.js";

const savedEnv = process.env.SEARCHAPI_KEY;

beforeEach(() => {
  resetAlibabaCache();
  delete process.env.SEARCHAPI_KEY;
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (savedEnv === undefined) delete process.env.SEARCHAPI_KEY;
  else process.env.SEARCHAPI_KEY = savedEnv;
});

describe("parseAlibabaPayload", () => {
  it("normalizes the saved fixture into 5 complete products", () => {
    const products = parseAlibabaPayload({
      organic_results: [
        {
          title: "Test earbuds",
          image: "https://example.com/a.jpg",
          price_tiers: [
            { min_quantity: 1, max_quantity: 999, price: "USD 2.30" },
            { min_quantity: 1000, price_value: 2.25 },
          ],
          minimum_order: "2 pieces",
          supplier: { name: "Acme", country: "CN", years: 4, verified: true },
        },
      ],
    });
    expect(products).toHaveLength(1);
    const p = products[0];
    expect(p.title).toBe("Test earbuds");
    expect(p.image).toBe("https://example.com/a.jpg");
    expect(p.price_tiers).toEqual([
      { min_qty: 1, max_qty: 999, price_usd: 2.3, text: "USD 2.30" },
      { min_qty: 1000, max_qty: null, price_usd: 2.25, text: "≥1000 · USD 2.25" },
    ]);
    expect(p.minimum_order).toBe(2);
    expect(p.unit).toBe("pieces");
    expect(p.supplier).toEqual({ name: "Acme", country: "CN", years: 4, verified: true });
  });

  it("parses string price tiers and caps at 5 results", () => {
    const raw = {
      results: Array.from({ length: 7 }, (_, i) => ({
        title: `Earbuds ${i + 1}`,
        price_tiers: "1-999 pieces: $2.30\n1,000-4,999 pieces: $2.25\n≥5,000 pieces: $2.15",
        minimum_order: { quantity: 5, unit: "units" },
      })),
    };
    const products = parseAlibabaPayload(raw);
    expect(products).toHaveLength(5);
    expect(products[0].price_tiers).toEqual([
      { min_qty: 1, max_qty: 999, price_usd: 2.3, text: "1-999 pieces: $2.30" },
      { min_qty: 1000, max_qty: 4999, price_usd: 2.25, text: "1,000-4,999 pieces: $2.25" },
      { min_qty: 5000, max_qty: null, price_usd: 2.15, text: "≥5,000 pieces: $2.15" },
    ]);
    expect(products[0].minimum_order).toBe(5);
    expect(products[0].unit).toBe("units");
  });
});

describe("GET /api/alibaba", () => {
  it("rejects empty or too-short queries with 400", async () => {
    for (const q of ["", "  a  "]) {
      const res = await GET(new Request(`http://localhost/api/alibaba?q=${encodeURIComponent(q)}`));
      expect(res.status).toBe(400);
    }
    const res = await GET(new Request("http://localhost/api/alibaba"));
    expect(res.status).toBe(400);
  });

  it("trims and collapses whitespace in the query", () => {
    expect(cleanQuery("  wireless   earbuds  ")).toBe("wireless earbuds");
    expect(cleanQuery(null)).toBeNull();
  });

  it("serves the fixture (marked stale) when the key is missing", async () => {
    const res = await GET(new Request("http://localhost/api/alibaba?q=earbuds"));
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.source).toBe("fixture");
    expect(body.stale).toBe(true);
    expect(body.reason).toBe("no-key");
    expect(body.products).toHaveLength(5);
    expect(body.products[0].supplier.name).toBe("Shenzhen Xianyan Digital Co., Ltd.");
    expect(body.products[0].price_tiers.map((t: { price_usd: number }) => t.price_usd)).toEqual([6.88]);
    expect(body.products[1].price_tiers.map((t: { price_usd: number }) => t.price_usd)).toEqual([7.65, 7.47, 7.24, 4.55]);
  });

  it("returns live results, caches identical queries and never leaks the key", async () => {
    process.env.SEARCHAPI_KEY = "secret-searchapi-key";
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const u = new URL(String(input));
      expect(u.searchParams.get("engine")).toBe("alibaba_search");
      expect(u.searchParams.get("q")).toBe("earbuds");
      return new Response(
        JSON.stringify({
          organic_results: [
            {
              title: "Live earbuds",
              image: "https://example.com/live.jpg",
              price_tiers: [{ min_quantity: 10, max_quantity: 99, price: "$1.99" }],
              minimum_order: "10 pieces",
              supplier: { name: "Live Co", country: "CN", years: 5, verified: true },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await GET(new Request("http://localhost/api/alibaba?q=earbuds"));
    const text = await res.text();
    expect(text).not.toContain("secret-searchapi-key");
    const body = JSON.parse(text);
    expect(body.source).toBe("live");
    expect(body.stale).toBe(false);
    expect(body.products).toHaveLength(1);
    expect(body.products[0].price_tiers[0].price_usd).toBe(1.99);

    await searchAlibaba("earbuds");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the fixture on 429 / trial exhausted and hides the key", async () => {
    process.env.SEARCHAPI_KEY = "secret-searchapi-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ error: "rate limit exceeded" }), { status: 429 })),
    );
    const res = await GET(new Request("http://localhost/api/alibaba?q=earbuds"));
    const text = await res.text();
    expect(text).not.toContain("secret-searchapi-key");
    const body = JSON.parse(text);
    expect(body.source).toBe("fixture");
    expect(body.stale).toBe(true);
    expect(body.reason).toBe("rate-limited");
    expect(body.products).toHaveLength(5);

    resetAlibabaCache();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("timeout");
      }),
    );
    const body2 = (await (await GET(new Request("http://localhost/api/alibaba?q=earbuds"))).json()) as any;
    expect(body2.source).toBe("fixture");
    expect(body2.reason).toBe("error");
    expect(body2.products).toHaveLength(5);
  });
});
