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

/** Values the model is allowed to write: the JSON numbers and their % / ratio forms. */
export function allowedValues(json: unknown): number[] {
  const base = jsonNumbers(json);
  const allowed: number[] = [];
  for (const n of base) {
    allowed.push(n, n * 100, n / 100, Math.abs(n));
  }
  // Frequencies like "5 de cada 10" and dates (day/year) come from JSON fields too;
  // "10" is always fine because the report talks about 10 cases.
  allowed.push(10);
  return allowed;
}

/** Numbers in the text that are NOT backed by the engine JSON. */
export function fabricatedNumbers(text: string, json: unknown): string[] {
  const allowed = allowedValues(json);
  const bad: string[] = [];
  for (const tok of extractNumbers(text)) {
    const ok = tok.values.some((v) => allowed.some((a) => near(v, a)));
    if (!ok) bad.push(tok.raw);
  }
  return bad;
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

  if (r.benefitExpires && r.arrivalIso && r.benefitValidUntil) {
    sentences.push(
      es
        ? `Tu carga llega el ${r.arrivalIso}; el arancel 0 % vence el ${r.benefitValidUntil}. Si vence, ganas plata en ${r.expiredWinsOfTen ?? 0} de cada 10 casos.`
        : `Your cargo arrives on ${r.arrivalIso}; the 0% duty ends on ${r.benefitValidUntil}. If it ends, you make money in ${r.expiredWinsOfTen ?? 0} of every 10 cases.`,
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
Reglas de números: SOLO puedes usar números que aparezcan en el JSON. No sumes, redondees ni inventes cifras. Si un número no está en el JSON, no lo escribas.
Usa frecuencias ("5 de cada 10 casos") en vez de porcentajes cuando puedas. Nunca prometas ganancias. No uses FOB, CIF, GA, landed, mediana, escenario ni ρ.
Responde solo con el texto del reporte, sin título ni viñetas.`;

const VOICE_EN = `Write like a friend who knows customs and tells you the truth before you send your money. Clear, warm, direct. Short sentences (max 15 words).
Write 4 to 6 short sentences in this order: 1) verdict in plain words; 2) the one thing that most puts your money at risk; 3) what to check before paying (one action); 4) one honest limit.
Number rules: ONLY use numbers that appear in the JSON. Do not add, round or invent figures. If a number is not in the JSON, do not write it.
Use frequencies ("5 of every 10 cases") instead of percentages when you can. Never promise a profit. No jargon (FOB, CIF, GA, landed, median, scenario, ρ).
Answer with the report text only, no title or bullets.`;

/** Chat messages for /api/explain. */
export function explainMessages(
  r: ReportJson,
  correction?: string,
): Array<{ role: "system" | "user"; content: string }> {
  const es = r.lang === "es";
  return [
    { role: "system", content: es ? VOICE_ES : VOICE_EN },
    {
      role: "user",
      content: `${es ? "Datos del motor (JSON):" : "Engine data (JSON):"}\n${JSON.stringify(r)}${
        correction ? `\n\n${correction}` : ""
      }`,
    },
  ];
}

/** Correction message after a failed fidelity check. */
export function correctionMessage(bad: string[], lang: "es" | "en"): string {
  return lang === "es"
    ? `Tu texto usó números que no están en el JSON: ${bad.join(", ")}. Reescríbelo usando solo números del JSON.`
    : `Your text used numbers that are not in the JSON: ${bad.join(", ")}. Rewrite it using only numbers from the JSON.`;
}
