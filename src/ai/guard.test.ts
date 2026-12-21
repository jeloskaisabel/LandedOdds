import { describe, expect, it, vi } from "vitest";
import {
  correctionMessage,
  explainMessages,
  fabricatedNumbers,
  modelReport,
  templateReport,
  type ReportJson,
} from "./guard.js";
import { POST as explainPOST } from "../../api/explain.js";
import { POST as classifyPOST } from "../../api/classify.js";
import {
  classifyJsonSchema,
  parseListingOffline,
  sanitizeClassify,
} from "./classify.js";
import { readFileSync } from "node:fs";

const report: ReportJson = {
  lang: "es",
  verdict: "risky",
  winsOfTen: 5,
  lossesOfTen: 5,
  probLoss: 0.52,
  probTarget: 0.3,
  targetMarginPct: 0.3,
  naiveMarginPct: 1.09,
  realMargin: { p10: -0.4, p50: 0.12, p90: 0.55 },
  paybackMonths: { p10: 3.2, p50: 7.8, p90: null },
  paybackNeverPct: 0.2,
  topDrivers: [{ label: "el precio de venta", spearman: 0.81 }],
  product: "Audífonos bluetooth",
  category: "Electrónica de consumo pequeña",
  gaRatePct: 15,
  shippingMode: "Courier express (aéreo)",
  landedUsd: 1270,
  landedBs: 15244,
  units: 200,
  salePriceBs: 80,
  fobUnitUsd: 3.2,
  fxPay: 12,
};

describe("number-fidelity guard", () => {
  it("accepts numbers that are in the engine JSON (incl. % and frequency forms)", () => {
    const text =
      "Con estos números, es arriesgado. Ganas plata en 5 de cada 10 casos. El precio es Bs 80 y el arancel 15 %.";
    expect(fabricatedNumbers(text, report)).toEqual([]);
  });

  it("flags a fabricated number", () => {
    const text = "Ganas plata en 5 de cada 10 casos y tu ganancia será de Bs 9.876.";
    expect(fabricatedNumbers(text, report)).toEqual(["9.876"]);
  });

  it("flags a number close to but not equal to an engine value", () => {
    expect(fabricatedNumbers("Tu margen es 13 % seguro.", report)).toEqual(["13"]);
  });

  it("accepts tokens equal to an allowed value rounded to 0–2 decimals (13,6 % for 0.13627)", () => {
    const r: ReportJson = {
      ...report,
      realMargin: { p10: -0.415, p50: 0.13627, p90: 0.55 },
      paybackMonths: { p10: 3.24, p50: 3.94, p90: null },
    };
    expect(
      fabricatedNumbers("Tu margen típico es 13,6 % y recuperas la plata en unos 4 meses.", r),
    ).toEqual([]);
    expect(fabricatedNumbers("Ganas en 13,63 % de los casos.", r)).toEqual([]);
    expect(fabricatedNumbers("Probamos 10.000 escenarios.", r)).toEqual([]);
    // Invented figures are still rejected even after rounding.
    expect(fabricatedNumbers("Tu margen es 13,6 % y ganas Bs 9.876.", r)).toEqual(["9.876"]);
    expect(fabricatedNumbers("Tu margen es 17 % seguro.", r)).toEqual(["17"]);
  });

  it("modelReport sends UI-rounded values, dates, decree and 10.000 scenarios", () => {
    const r: ReportJson = {
      ...report,
      realMargin: { p10: -0.415, p50: 0.13627, p90: 0.55 },
      paybackMonths: { p10: 3.24, p50: 3.94, p90: null },
      gaDecree: "DS 5518",
      benefitExpires: true,
      arrivalIso: "2027-01-29",
      benefitValidUntil: "2026-12-31",
      expiredWinsOfTen: 7,
    };
    const p = modelReport(r);
    expect(p.realMarginPct).toEqual({ p10: -41.5, p50: 13.6, p90: 55 });
    expect(p.paybackMonths).toEqual({ p10: 3.2, p50: 3.9, p90: null });
    expect(p.scenarios).toBe(10000);
    expect(p.paybackNeverOfTen).toBe(2);
    // Dates go to the model readable ("29 de enero de 2027"), never ISO.
    expect(p.arrivalDate).toBe("29 de enero de 2027");
    expect(p.benefitValidUntilDate).toBe("31 de diciembre de 2026");
    expect(p.arrivalIso).toBeUndefined();
    expect(p.gaDecree).toBe("DS 5518");
    const user = explainMessages(r)[1].content;
    expect(user).toContain('"p50":13.6');
    expect(user).not.toContain("0.13627");
    expect(user).toContain("29 de enero de 2027");
    expect(
      fabricatedNumbers(
        "Tu carga llega el 29 de enero de 2027 y el arancel 0 % vence el 31 de diciembre de 2026 según el DS 5518. Si vence, ganas en 7 de cada 10 casos.",
        [r, p],
      ),
    ).toEqual([]);
  });

  it("the engine-only template always passes its own guard", () => {
    const text = templateReport(report);
    expect(fabricatedNumbers(text, report)).toEqual([]);
    expect(text.split(/(?<=\.)\s+/).length).toBeLessThanOrEqual(6);
    const expiring: ReportJson = {
      ...report,
      benefitExpires: true,
      arrivalIso: "2027-01-29",
      benefitValidUntil: "2026-12-31",
      expiredWinsOfTen: 7,
    };
    expect(fabricatedNumbers(templateReport(expiring), expiring)).toEqual([]);
  });

  it("correction message names the bad numbers", () => {
    expect(correctionMessage(["9.876"], "es")).toContain("9.876");
  });
});

describe("/api/explain", () => {
  const req = () =>
    new Request("http://local/api/explain", {
      method: "POST",
      body: JSON.stringify({ report }),
    });

  it("without a key returns the engine-only template", async () => {
    delete process.env.FIREWORKS_API_KEY;
    const res = await explainPOST(req());
    const data = await res.json();
    expect(data.source).toBe("template");
    expect(data.text).toBe(templateReport(report));
  });

  it("fabricated number → retry → valid answer is returned with the model name and ms", async () => {
    process.env.FIREWORKS_API_KEY = "test-key";
    const calls: string[] = [];
    const mockFetch = vi.fn(async (_url: unknown, init?: { body?: string }) => {
      const body = JSON.parse(init?.body ?? "{}");
      calls.push(JSON.stringify(body.messages));
      const bad = calls.length === 1;
      const content = bad
        ? "Vas a ganar Bs 9.876 seguro."
        : "Con estos números, es arriesgado. Ganas en 5 de cada 10 casos.";
      return new Response(
        JSON.stringify({ choices: [{ message: { content } }] }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", mockFetch);
    const res = await explainPOST(req());
    const data = await res.json();
    expect(data.source).toBe("model");
    expect(data.retries).toBe(1);
    expect(data.model).toContain("deepseek");
    expect(typeof data.ms).toBe("number");
    expect(calls[0]).toContain("realMarginPct"); // rounded payload, not raw ratios
    expect(calls[1]).toContain("9.876"); // correction message sent on retry
    vi.unstubAllGlobals();
    delete process.env.FIREWORKS_API_KEY;
  });

  it("accepts a rounded answer from the primary model without retries", async () => {
    process.env.FIREWORKS_API_KEY = "test-key";
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  "Con estos números, es arriesgado. Ganas en 5 de cada 10 casos. Tu margen típico es 12,0 % y recuperas la plata en unos 7,8 meses. Revisa el precio de venta antes de pagar. Esto es una guía, no un trámite oficial.",
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", mockFetch);
    const res = await explainPOST(req());
    const data = await res.json();
    expect(data.source).toBe("model");
    expect(data.retries).toBe(0);
    expect(data.model).toContain("deepseek");
    expect(mockFetch).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
    delete process.env.FIREWORKS_API_KEY;
  });

  it("fabricated number twice → engine-only template", async () => {
    process.env.FIREWORKS_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({ choices: [{ message: { content: "Ganas Bs 9.876 siempre." } }] }),
          { status: 200 },
        ),
      ),
    );
    const res = await explainPOST(req());
    const data = await res.json();
    expect(data.source).toBe("template");
    expect(data.text).toBe(templateReport(report));
    vi.unstubAllGlobals();
    delete process.env.FIREWORKS_API_KEY;
  });
});

describe("classify", () => {
  it("schema restricts category to the data/categories.json ids", () => {
    const schema = classifyJsonSchema();
    expect(schema.properties.category.enum).toContain("electronics_small");
    expect(schema.properties.category.enum).not.toContain("weapons");
  });

  it("offline parser reads the demo Alibaba listing (price tier, MOQ, category)", () => {
    const text = readFileSync("docs/demo/earbuds.txt", "utf8");
    const r = parseListingOffline(text);
    expect(r.category).toBe("electronics_small");
    expect(r.fobUsd.min).toBeCloseTo(2.3, 6);
    expect(r.fobUsd.max).toBeCloseTo(2.89, 6);
    expect(r.moq).toBeGreaterThanOrEqual(1);
    expect(r.unitsSuggested).toBeGreaterThanOrEqual(r.moq);
    expect(r.source).toBe("offline");
    expect(r.gaRange).toEqual([0.1, 0.2]); // from data/categories.json
  });

  it("reads sale price, units and capital from the user's own text", () => {
    const r = parseListingOffline(
      "quiero traer 500 mochilas escolares de china a 4 dolares cada una y venderlas a 100 bs con $us 2.500 para invertir",
    );
    expect(r.salePriceBs).toBe(100);
    expect(r.units).toBe(500);
    expect(r.capitalUsd).toBe(2500);
    // The capital "$us 2.500" is not the unit price; "a 4 dolares" is.
    expect(r.fobUsd).toEqual({ min: 4, max: 4 });
    expect(r.productName).toBe("Mochilas escolares");
    expect(r.category).toBe("apparel");
    // A plain Alibaba listing has none of the user's own numbers.
    const listing = parseListingOffline(readFileSync("docs/demo/earbuds.txt", "utf8"));
    expect(listing.salePriceBs).toBeNull();
    expect(listing.capitalUsd).toBeNull();
  });

  it("sanitize keeps the three optional fields and treats 0/missing as null", () => {
    const r = sanitizeClassify(
      { productName: "Mochilas", category: "apparel", fobUsd: { min: 4, max: 4 }, moq: 10, unitsSuggested: 200, salePriceBs: 100, units: 500, capitalUsd: 2500, confidence: 0.9, question: null },
      { model: "m", ms: 1 },
    );
    expect(r?.salePriceBs).toBe(100);
    expect(r?.units).toBe(500);
    expect(r?.capitalUsd).toBe(2500);
    const empty = sanitizeClassify(
      { productName: "X", category: "apparel", fobUsd: { min: 4, max: 4 }, moq: 1, unitsSuggested: 100, salePriceBs: 0, units: null, capitalUsd: null, confidence: 0.9, question: null },
      { model: "m", ms: 1 },
    );
    expect(empty?.salePriceBs).toBeNull();
    expect(empty?.units).toBeNull();
    expect(empty?.capitalUsd).toBeNull();
  });

  it("sanitize rejects an invented category and takes GA from the data file", () => {
    const bad = sanitizeClassify(
      { productName: "X", category: "weapons", fobUsd: { min: 1, max: 2 }, moq: 1, unitsSuggested: 100, confidence: 0.9, question: null },
      { model: "m", ms: 1 },
    );
    expect(bad?.category).toBe("");
    expect(bad?.gaRange).toBeNull();
    const good = sanitizeClassify(
      { productName: "Audífonos", category: "electronics_small", fobUsd: { min: 3, max: 2 }, moq: 5, unitsSuggested: 200, confidence: 0.8, question: null },
      { model: "m", ms: 1 },
    );
    expect(good?.fobUsd).toEqual({ min: 2, max: 3 });
    expect(good?.gaRange).toEqual([0.1, 0.2]);
  });

  it("/api/classify without a key returns the offline result, and URL-only requests fail gracefully", async () => {
    delete process.env.FIREWORKS_API_KEY;
    const res = await classifyPOST(
      new Request("http://local/api/classify", {
        method: "POST",
        body: JSON.stringify({ text: "Audífonos bluetooth USD 3,20-4,50 MOQ: 50 unidades" }),
      }),
    );
    const data = await res.json();
    expect(data.source).toBe("offline");
    expect(data.fobUsd).toEqual({ min: 3.2, max: 4.5 });
    expect(data.moq).toBe(50);

    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("blocked"); }));
    const blocked = await classifyPOST(
      new Request("http://local/api/classify", {
        method: "POST",
        body: JSON.stringify({ url: "https://www.alibaba.com/product-detail/x.html" }),
      }),
    );
    const b = await blocked.json();
    expect(b.error).toBe("url-blocked");
    vi.unstubAllGlobals();
  });
});
