/**
 * Number-fidelity guard: the language model may only use numbers that exist
 * in the engine JSON. Pure TypeScript, no dependencies, shared by the server
 * function (api/explain.ts) and the UI fallback.
 */

export type Verdict = "ok" | "risky" | "no";

export interface ReportJson {
  lang: "es" | "en";
  verdict: Verdict;
  winsOfTen: number;
  lossesOfTen: number;
  probLoss: number;
  probTarget: number;
  targetMarginPct: number;
  naiveMarginPct: number;
  realMargin: { p10: number; p50: number; p90: number };
  paybackMonths: { p10: number | null; p50: number | null; p90: number | null };
  paybackNeverPct: number;
  topDrivers: Array<{ label: string; spearman: number }>;
  product: string;
  category: string;
  gaRatePct: number;
  gaDecree?: string;
  benefitActive?: boolean;
  benefitExpires?: boolean;
  arrivalIso?: string;
  benefitValidUntil?: string;
  /** Readable dates for the report text ("31 de diciembre de 2026"), never ISO. */
  arrivalDate?: string;
  benefitValidUntilDate?: string;
  shippingMode: string;
  courierOk?: boolean;
  courierCapUsd?: number;
  landedUsd: number;
  landedBs: number;
  units: number;
  salePriceBs: number;
  fobUnitUsd: number;
  fxPay: number;
  expiredWinsOfTen?: number;
}

/** All numbers inside a JSON value, normalized to JS numbers. */
export function jsonNumbers(value: unknown, out: number[] = []): number[] {
  if (typeof value === "number" && Number.isFinite(value)) out.push(value);
  else if (typeof value === "string") {
    // Dates ("2027-01-29") and decree ids ("DS 5518") are part of the engine JSON too.
    for (const tok of extractNumbers(value)) out.push(...tok.values);
  } else if (Array.isArray(value)) for (const v of value) jsonNumbers(v, out);
  else if (value && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) jsonNumbers(v, out);
  }
  return out;
}

/** Split a numeric token like "1.234,56", "14,94", "10.000" into candidate values. */
function candidates(token: string): number[] {
  const clean = token.replace(/\s/g, "");
  const res: number[] = [];
  const push = (s: string) => {
    const n = Number(s);
    if (Number.isFinite(n)) res.push(n);
  };
  // Plain dot decimal / integer.
  push(clean);
  // Spanish format: dots are thousands, comma is decimal.
  const es = clean.replace(/\./g, "").replace(",", ".");
  push(es);
  // Comma as thousands.
  push(clean.replace(/,/g, ""));
  // "1,234.56" US format.
  push(clean.replace(/,/g, ""));
  return res;
}

export interface NumberToken {
  raw: string;
  values: number[];
}

/** Every number-like token in the text with its plausible values. */
export function extractNumbers(text: string): NumberToken[] {
  const out: NumberToken[] = [];
  const re = /-?\d[\d.,]*\d|-?\d/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0].replace(/[.,]$/, "");
    out.push({ raw, values: candidates(raw) });
  }
  return out;
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-6);
}

/** Round to 0, 1 or 2 decimals the way the UI shows numbers. */
export function roundTo(n: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round((n + Math.sign(n) * Number.EPSILON) * f) / f;
}

/** Values the model is allowed to write: the JSON numbers and their % / ratio forms. */
export function allowedValues(json: unknown): number[] {
  const base = jsonNumbers(json);
  const allowed: number[] = [];
  for (const n of base) {
    allowed.push(n, n * 100, n / 100, Math.abs(n));
  }
  // Frequencies like "5 de cada 10" and dates (day/year) come from JSON fields too;
  // "10" is always fine because the report talks about 10 cases, "0" for 0 % duty,
  // and "10.000" for the Monte Carlo scenarios.
  allowed.push(0, 10, 10000);
  return allowed;
}

/** Values that may be rounded to 0–2 decimals (not the /100 ratio form: 1270/100 = 12.7 → "13" would pass). */
function roundableValues(json: unknown): number[] {
  const base = jsonNumbers(json);
  const out: number[] = [];
  for (const n of base) out.push(n, n * 100, Math.abs(n));
  out.push(0, 10, 10000);
  return out;
}

/** A token is backed if it equals an allowed value or that value rounded to 0–2 decimals. */
function backedBy(v: number, allowed: number[], roundable: number[]): boolean {
  if (allowed.some((a) => near(v, a))) return true;
  for (const a of roundable) {
    for (const d of [0, 1, 2]) {
      // Do not let small fractions (< 1) round to 0 or 1 at 0 decimals.
      if (d === 0 && Math.abs(a) < 1) continue;
      if (near(v, roundTo(a, d))) return true;
    }
  }
  return false;
}

/** Numbers in the text that are NOT backed by the engine JSON. */
export function fabricatedNumbers(text: string, json: unknown): string[] {
  const allowed = allowedValues(json);
  const roundable = roundableValues(json);
  const bad: string[] = [];
  for (const tok of extractNumbers(text)) {
    const ok = tok.values.some((v) => backedBy(v, allowed, roundable));
    if (!ok) bad.push(tok.raw);
  }
  return bad;
}

/**
 * The report JSON as the model and the UI see it: percentages in points with
 * 1 decimal (13,6 % instead of 0.13627), money whole, dates and DS numbers kept
 * as strings, plus the 10.000 scenarios. Sent to /api/explain instead of the
 * raw ratios so the model never has to round them itself.
 */
export function modelReport(r: ReportJson): Record<string, unknown> {
  const pct1 = (v: number) => roundTo(v * 100, 1);
  const one = (v: number | null) => (v === null ? null : roundTo(v, 1));
  const two = (v: number) => roundTo(v, 2);
  const whole = (v: number) => Math.round(v);
  return {
    lang: r.lang,
    verdict: r.verdict,
    winsOfTen: r.winsOfTen,
    lossesOfTen: r.lossesOfTen,
    probLossPct: pct1(r.probLoss),
    probTargetPct: pct1(r.probTarget),
    targetMarginPct: pct1(r.targetMarginPct),
    naiveMarginPct: pct1(r.naiveMarginPct),
    realMarginPct: {
      p10: pct1(r.realMargin.p10),
      p50: pct1(r.realMargin.p50),
      p90: pct1(r.realMargin.p90),
    },
    paybackMonths: {
      p10: one(r.paybackMonths.p10),
      p50: one(r.paybackMonths.p50),
      p90: one(r.paybackMonths.p90),
    },
    paybackNeverPct: pct1(r.paybackNeverPct),
    paybackNeverOfTen: Math.round(r.paybackNeverPct * 10),
    topDrivers: r.topDrivers.map((d) => ({ label: d.label, spearman: two(d.spearman) })),
    product: r.product,
    category: r.category,
    gaRatePct: whole(r.gaRatePct),
    gaDecree: r.gaDecree,
    benefitActive: r.benefitActive,
    benefitExpires: r.benefitExpires,
    arrivalDate: r.arrivalDate ?? (r.arrivalIso ? longDate(r.arrivalIso, r.lang) : undefined),
    benefitValidUntilDate:
      r.benefitValidUntilDate ??
      (r.benefitValidUntil ? longDate(r.benefitValidUntil, r.lang) : undefined),
    shippingMode: r.shippingMode,
    courierOk: r.courierOk,
    courierCapUsd: r.courierCapUsd === undefined ? undefined : whole(r.courierCapUsd),
    landedUsd: whole(r.landedUsd),
    landedBs: whole(r.landedBs),
    units: whole(r.units),
    salePriceBs: two(r.salePriceBs),
    fobUnitUsd: two(r.fobUnitUsd),
    fxPay: two(r.fxPay),
    expiredWinsOfTen: r.expiredWinsOfTen,
    scenarios: 10000,
  };
}

function longDate(iso: string, lang: "es" | "en"): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  return new Intl.DateTimeFormat(lang === "es" ? "es-BO" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

/** 4–6 short sentences from the engine JSON only, in the voice of docs/VOICE.md. */
export function templateReport(r: ReportJson): string {
  const es = r.lang === "es";
  const payback = r.paybackMonths.p50;
  const driver = r.topDrivers[0]?.label;
  const fmt = (n: number, d = 1) =>
    new Intl.NumberFormat(es ? "es-BO" : "en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    }).format(n);
  const sentences: string[] = [];

  if (r.verdict === "ok") {
    sentences.push(es ? "Con estos números, te conviene." : "With these numbers, it's worth it.");
  } else if (r.verdict === "risky") {
    sentences.push(es ? "Con estos números, es arriesgado." : "With these numbers, it's risky.");
  } else {
    sentences.push(
      es ? "Con estos números, así no te conviene." : "With these numbers, it's not worth it.",
    );
  }

  sentences.push(
    es
      ? `Ganas plata en ${r.winsOfTen} de cada 10 casos y pierdes en ${r.lossesOfTen}.`
      : `You make money in ${r.winsOfTen} of every 10 cases and lose in ${r.lossesOfTen}.`,
  );

  sentences.push(
    payback === null
      ? es
        ? "En el caso típico no recuperas tu plata."
        : "In the typical case you don't get your money back."
      : es
        ? `Recuperas tu plata en unos ${fmt(payback, 1)} meses.`
        : `You get your money back in about ${fmt(payback, 1)} months.`,
  );

  if (r.benefitExpires && (r.arrivalDate || r.arrivalIso) && (r.benefitValidUntilDate || r.benefitValidUntil)) {
    const arrival = r.arrivalDate ?? longDate(r.arrivalIso!, es ? "es" : "en");
    const until = r.benefitValidUntilDate ?? longDate(r.benefitValidUntil!, es ? "es" : "en");
    sentences.push(
      es
        ? `Tu carga llega el ${arrival}; el arancel 0 % vence el ${until}. Si vence, ganas plata en ${r.expiredWinsOfTen ?? 0} de cada 10 casos.`
        : `Your cargo arrives on ${arrival}; the 0% duty ends on ${until}. If it ends, you make money in ${r.expiredWinsOfTen ?? 0} of every 10 cases.`,
    );
  } else if (r.benefitActive && r.gaDecree) {
    sentences.push(
      es
        ? `Tu arancel es 0 % por el ${r.gaDecree} mientras tu carga llegue antes de que venza.`
        : `Your duty is 0% under ${r.gaDecree} as long as your cargo arrives before it ends.`,
    );
  }

  if (driver) {
    sentences.push(
      es
        ? `Lo que más mueve tu resultado es ${driver}.`
        : `What moves your result most is ${driver}.`,
    );
  }

  sentences.push(
    es
      ? `Antes de pagar, confirma el arancel (hoy ${fmt(r.gaRatePct, 0)} %) y el precio de venta (${fmt(r.salePriceBs, 0)} Bs) con tu despachante.`
      : `Before you pay, confirm the duty (${fmt(r.gaRatePct, 0)}% today) and the sale price (Bs ${fmt(r.salePriceBs, 0)}) with your customs broker.`,
  );

  sentences.push(
    es
      ? "Esto es una guía, no un trámite oficial."
      : "This is a guide, not an official procedure.",
  );

  // Keep the report to 4–6 sentences: drop the weakest middle sentence if needed.
  return (sentences.length > 6 ? [sentences[0], sentences[1], sentences[2], sentences[5], sentences[6], sentences[7]].filter(Boolean) : sentences).join(" ");
}

const VOICE_ES = `Escribe como un amigo que conoce la aduana y te dice la verdad antes de mandar tu plata. Claro, cálido, directo. Tuteo. Frases de máximo 15 palabras.
Escribe 4 a 6 frases cortas, en este orden: 1) veredicto en palabras simples; 2) lo que más pone en riesgo tu plata; 3) qué revisar antes de pagar (una acción); 4) un límite honesto.
Reglas de números: el JSON ya trae las cifras redondeadas como se ven en pantalla (porcentajes en %, meses y dólares). Úsalas tal cual aparecen, con el mismo redondeo; no las recalcules, no las sumes y no inventes cifras. Si un número no está en el JSON, no lo escribas. Escribe las fechas tal cual vienen en el JSON (por ejemplo "31 de diciembre de 2026"), nunca en formato ISO. En el JSON, winsOfTen = casos de cada 10 en que ganas y lossesOfTen = casos en que pierdes.
Usa frecuencias ("5 de cada 10 casos") en vez de porcentajes cuando puedas. Nunca prometas ganancias. No uses FOB, CIF, GA, landed, mediana, escenario ni ρ.
Responde solo con el texto del reporte, sin título ni viñetas.`;

const VOICE_EN = `Write like a friend who knows customs and tells you the truth before you send your money. Clear, warm, direct. Short sentences (max 15 words).
Write 4 to 6 short sentences in this order: 1) verdict in plain words; 2) the one thing that most puts your money at risk; 3) what to check before paying (one action); 4) one honest limit.
Number rules: the JSON already contains figures rounded the way the app shows them (percentages in %, months and dollars). Use them exactly as they appear, with the same rounding; do not recalculate, add or invent figures. If a number is not in the JSON, do not write it. Write dates exactly as they appear in the JSON (for example "December 31, 2026"), never in ISO format. In the JSON, winsOfTen = cases out of 10 where you win and lossesOfTen = cases where you lose.
Use frequencies ("5 of every 10 cases") instead of percentages when you can. Never promise a profit. No jargon (FOB, CIF, GA, landed, median, scenario, ρ).
Answer with the report text only, no title or bullets.`;

/** Chat messages for /api/explain. The user message carries the rounded modelReport. */
export function explainMessages(
  r: ReportJson,
  correction?: string,
): Array<{ role: "system" | "user"; content: string }> {
  const es = r.lang === "es";
  return [
    { role: "system", content: es ? VOICE_ES : VOICE_EN },
    {
      role: "user",
      content: `${es ? "Datos del motor (JSON):" : "Engine data (JSON):"}\n${JSON.stringify(modelReport(r))}${
        correction ? `\n\n${correction}` : ""
      }`,
    },
  ];
}

/** Correction message after a failed fidelity check. */
export function correctionMessage(bad: string[], lang: "es" | "en"): string {
  return lang === "es"
    ? `Tu texto usó números que no están en el JSON: ${bad.join(", ")}. Reescríbelo usando solo números del JSON, tal cual aparecen.`
    : `Your text used numbers that are not in the JSON: ${bad.join(", ")}. Rewrite it using only numbers from the JSON, exactly as they appear.`;
}
