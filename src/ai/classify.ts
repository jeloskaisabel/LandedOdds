import { CATEGORIES, categoryById } from "../data/index.js";

export interface ClassifyResult {
  productName: string;
  /** Must be an id from data/categories.json (enum), or "" when unsure. */
  category: string;
  fobUsd: { min: number; max: number };
  moq: number;
  unitsSuggested: number;
  confidence: number;
  question: string | null;
  gaRange: [number, number] | null;
  source: "model" | "offline";
  model: string;
  ms: number;
}

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

/** Read a server env var without depending on Node types in the browser build. */
export function serverEnv(key: string): string | undefined {
  const p = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return p?.env?.[key];
}

export const CLASSIFY_TEXT_MODEL =
  serverEnv("FIREWORKS_CLASSIFY_MODEL") ||
  "accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast";
export const CLASSIFY_VISION_MODEL =
  serverEnv("FIREWORKS_VISION_MODEL") || "accounts/fireworks/models/kimi-k3";
export const EXPLAIN_MODEL =
  serverEnv("FIREWORKS_EXPLAIN_MODEL") ||
  "accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast";
export const EXPLAIN_FALLBACK_MODEL =
  serverEnv("FIREWORKS_EXPLAIN_FALLBACK_MODEL") || "accounts/fireworks/models/glm-5p3-flash";

/** JSON schema for /api/classify: the category is an enum; the model never sets GA. */
export function classifyJsonSchema() {
  return {
    type: "object",
    properties: {
      productName: { type: "string" },
      category: { type: "string", enum: CATEGORY_IDS },
      fobUsd: {
        type: "object",
        properties: { min: { type: "number" }, max: { type: "number" } },
        required: ["min", "max"],
      },
      moq: { type: "integer" },
      unitsSuggested: { type: "integer" },
      confidence: { type: "number" },
      question: { type: ["string", "null"] },
    },
    required: ["productName", "category", "fobUsd", "moq", "unitsSuggested", "confidence", "question"],
  };
}

export const CLASSIFY_SYSTEM_PROMPT = `You read marketplace listings (Alibaba, 1688, Temu) for a Bolivian importer.
Return JSON only, matching the schema:
- productName: short product name in Spanish, max 60 characters.
- category: the closest id from the enum (never invent one).
- fobUsd: supplier price per unit range in USD from the listing's price tiers.
- moq: minimum order quantity in units (1 if not stated).
- unitsSuggested: a sensible first order for a beginner (between MOQ and 500).
- confidence: 0 to 1.
- question: one short question in Spanish if something important is missing (e.g. price or units), else null.
Never invent prices that are not in the listing.`;

const KEYWORDS: Array<[string, RegExp]> = [
  ["electronics_small", /aud[ií]fonos?|earbuds?|auricular|bluetooth|reloj|watch|cargador|charger|parlante|speaker|c[aá]mara|camera|tablet|laptop|celular|phone|funda|case|power bank/i],
  ["toys", /juguete|toy|peluche|muñeca|doll|rompecabezas|puzzle|did[aá]ctico/i],
  ["apparel", /polera|ropa|textil|textile|shirt|polo|pantal|jean|vestido|dress|calzado|zapat|shoe|gorra|medias|socks|tela/i],
  ["tools_hardware", /destornillador|screwdriver|herramienta|tool|taladro|drill|llave|wrench|martillo|hammer|ferreter|hardware/i],
  ["machinery", /maquinaria|m[aá]quina|machine|tractor|torno|prensa|compresor|generador|motor\b/i],
  ["raw_materials", /materia prima|insumo|resina|granulo|acero|steel|aluminio|aluminio|pl[aá]stico|plastic|tela por rollo/i],
];

/** Parse "USD 2,30-2,89" / "$1.67 - 1.99" / "US $ 3.2-4.0" → [min, max]. */
export function parsePriceTier(text: string): { min: number; max: number } | null {
  const m = text.match(/(?:USD?|US\s*\$|\$)\s*(\d+(?:[.,]\d+)?)\s*(?:-|–|—|to)\s*(?:USD?\s*|\$\s*)?(\d+(?:[.,]\d+)?)/i);
  if (!m) {
    const single = text.match(/(?:USD?|US\s*\$|\$)\s*(\d+(?:[.,]\d+)?)/i);
    if (!single) return null;
    const v = Number(single[1].replace(",", "."));
    return Number.isFinite(v) ? { min: v, max: v } : null;
  }
  const a = Number(m[1].replace(",", "."));
  const b = Number(m[2].replace(",", "."));
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { min: Math.min(a, b), max: Math.max(a, b) };
}

export function parseMoqFromText(text: string): number {
  const m = text.match(/MOQ\s*[:：]?\s*(\d[\d.,]*)/i) ?? text.match(/(?:m[ií]nimo|minimum|min\.?)\s*[:：]?\s*(\d[\d.,]*)/i);
  if (!m) return 0;
  const n = Number(m[1].replace(/[.,]/g, ""));
  return Number.isFinite(n) ? Math.floor(n) : 0;
}

function guessCategory(text: string): string {
  let best = "";
  let bestHits = 0;
  for (const [id, re] of KEYWORDS) {
    const hits = (text.match(new RegExp(re.source, "gi")) ?? []).length;
    if (hits > bestHits) {
      bestHits = hits;
      best = id;
    }
  }
  return best;
}

/** Deterministic fallback when Fireworks is unreachable: same shape, source "offline". */
export function parseListingOffline(text: string): ClassifyResult {
  const t0 = Date.now();
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  // Product name: first descriptive line that is not navigation boilerplate.
  const skip = /^(search|buscar|entregar|todas las|fabricantes|acerca|centro de|vende|next slide|previous|ver m[aá]s|·+)/i;
  const productish = /aud[ií]fono|auricular|earbud|juguete|toy|polera|ropa|textil|shirt|destornillador|herramienta|tool|maquinaria|m[aá]quina|machine|resina|materia|insumo/i;
  const nameLine =
    lines.find(
      (l) =>
        l.length >= 25 &&
        l.length <= 140 &&
        !skip.test(l) &&
        !/[?¿]/.test(l) &&
        productish.test(l),
    ) ??
    lines.find((l) => l.length > 12 && l.length < 140 && !skip.test(l) && !/^(USD|\$|MOQ|[?¿])/i.test(l)) ??
    lines[0] ??
    "";
  const productName = nameLine.slice(0, 60);
  const tier = parsePriceTier(text);
  const moq = parseMoqFromText(text) || 1;
  const category = guessCategory(text) || "electronics_small";
  const cat = categoryById(category);
  const unitsSuggested = Math.min(500, Math.max(moq, 200));
  return {
    productName,
    category,
    fobUsd: tier ?? { min: 0, max: 0 },
    moq,
    unitsSuggested,
    confidence: tier ? 0.45 : 0.15,
    question: tier ? null : "No encontré el precio en el anuncio. ¿Cuánto cuesta cada unidad?",
    gaRange: cat ? cat.gaRange : null,
    source: "offline",
    model: "reglas locales",
    ms: Date.now() - t0,
  };
}

/** Validate a model response and attach the GA range from data/categories.json. */
export function sanitizeClassify(
  raw: unknown,
  meta: { model: string; ms: number },
): ClassifyResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const category = typeof r.category === "string" && CATEGORY_IDS.includes(r.category) ? r.category : "";
  const cat = category ? categoryById(category) : undefined;
  const fob = r.fobUsd as { min?: unknown; max?: unknown } | undefined;
  const min = Number(fob?.min);
  const max = Number(fob?.max);
  const fobUsd =
    Number.isFinite(min) && Number.isFinite(max)
      ? { min: Math.min(min, max), max: Math.max(min, max) }
      : { min: 0, max: 0 };
  const num = (v: unknown, d: number) => (Number.isFinite(Number(v)) ? Number(v) : d);
  return {
    productName: String(r.productName ?? "").slice(0, 80),
    category,
    fobUsd,
    moq: Math.max(1, Math.round(num(r.moq, 1))),
    unitsSuggested: Math.max(1, Math.round(num(r.unitsSuggested, 200))),
    confidence: Math.min(1, Math.max(0, num(r.confidence, 0.5))),
    question: typeof r.question === "string" && r.question.trim() ? r.question.trim() : null,
    gaRange: cat ? cat.gaRange : null,
    source: "model",
    model: meta.model,
    ms: meta.ms,
  };
}
