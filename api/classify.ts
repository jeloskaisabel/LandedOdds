import {
  CLASSIFY_SYSTEM_PROMPT,
  CLASSIFY_TEXT_MODEL,
  CLASSIFY_VISION_MODEL,
  classifyJsonSchema,
  parseListingOffline,
  sanitizeClassify,
} from "../src/ai/classify.js";
import { callFireworks, hasFireworksKey } from "./_fireworks.js";

const URL_ONLY = /^https?:\/\/\S+$/i;

/** Fetch a pasted URL server-side with a 5 s timeout. Marketplaces usually block bots. */
async function fetchListing(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; LandedOdds/1.0)" },
    });
    if (!res.ok) return null;
    const html = await res.text();
    return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 6000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * POST /api/classify — { text?, imageBase64?, mime?, url? }.
 * Returns { productName, category, fobUsd {min,max}, moq, unitsSuggested,
 * confidence, question, gaRange, source, model, ms }. GA range always comes
 * from data/categories.json, never from the model.
 */
export async function POST(req: Request): Promise<Response> {
  const t0 = Date.now();
  let body: { text?: string; imageBase64?: string; mime?: string; url?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-request" }, { status: 400 });
  }
  let text = (body.text ?? "").trim();
  const image = body.imageBase64;
  const url = (body.url ?? (URL_ONLY.test(text) ? text : "")).trim();

  if (url && !image && (!text || URL_ONLY.test(text))) {
    const fetched = await fetchListing(url);
    if (!fetched) {
      return Response.json({
        error: "url-blocked",
        message:
          "La página no dejó leer el anuncio. Pega el texto del anuncio o sube una captura.",
      });
    }
    text = fetched;
  }

  if (!image && !text) return Response.json({ error: "empty" }, { status: 400 });

  if (!hasFireworksKey()) {
    if (image) {
      return Response.json({
        error: "offline-image",
        message: "Sin conexión con la IA: pega el texto del anuncio.",
      });
    }
    return Response.json(parseListingOffline(text));
  }

  const schema = classifyJsonSchema();
  const responseFormat = {
    type: "json_schema",
    json_schema: { name: "classify_product", schema, strict: true },
  };

  try {
    if (image) {
      const res = await callFireworks({
        model: CLASSIFY_VISION_MODEL,
        messages: [
          { role: "system", content: CLASSIFY_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: "Read this marketplace listing screenshot and return the JSON." },
              { type: "image_url", image_url: { url: `data:${body.mime || "image/png"};base64,${image}` } },
            ],
          },
        ],
        responseFormat,
        maxTokens: 400,
        timeoutMs: 25000,
      });
      const parsed = sanitizeClassify(JSON.parse(res.content), { model: res.model, ms: Date.now() - t0 });
      if (parsed) return Response.json(parsed);
    } else {
      const res = await callFireworks({
        model: CLASSIFY_TEXT_MODEL,
        messages: [
          { role: "system", content: CLASSIFY_SYSTEM_PROMPT },
          { role: "user", content: text.slice(0, 6000) },
        ],
        responseFormat,
        maxTokens: 500,
        timeoutMs: 15000,
        reasoningEffort: "none",
      });
      const parsed = sanitizeClassify(JSON.parse(res.content), { model: res.model, ms: Date.now() - t0 });
      if (parsed) return Response.json(parsed);
    }
  } catch {
    // fall through to the offline parser
  }

  if (image) {
    return Response.json({
      error: "model-failed",
      message: "La IA no respondió con la captura. Pega el texto del anuncio.",
    });
  }
  return Response.json(parseListingOffline(text));
}
