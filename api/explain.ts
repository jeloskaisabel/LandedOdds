import {
  correctionMessage,
  explainMessages,
  fabricatedNumbers,
  templateReport,
  type ReportJson,
} from "../src/ai/guard.js";
import { EXPLAIN_FALLBACK_MODEL, EXPLAIN_MODEL } from "../src/ai/classify.js";
import { callFireworks, hasFireworksKey } from "./_fireworks.js";

/**
 * POST /api/explain — { report: ReportJson } → { text, model, ms, source, retries }.
 * The model writes the report from the engine JSON only. A number-fidelity
 * guard rejects any figure that is not in the JSON: retry once, then fall
 * back to the engine-only template (and to the fallback model).
 */
export async function POST(req: Request): Promise<Response> {
  const t0 = Date.now();
  let body: { report?: ReportJson };
  try {
    body = (await req.json()) as { report?: ReportJson };
  } catch {
    return Response.json({ error: "bad-request" }, { status: 400 });
  }
  const report = body.report;
  if (!report || typeof report !== "object") {
    return Response.json({ error: "missing-report" }, { status: 400 });
  }
  const template = templateReport(report);
  if (!hasFireworksKey()) {
    return Response.json({
      text: template,
      model: "plantilla del motor (sin clave)",
      ms: Date.now() - t0,
      source: "template",
      retries: 0,
    });
  }

  let retries = 0;
  let lastError = "";
  for (const model of [EXPLAIN_MODEL, EXPLAIN_FALLBACK_MODEL]) {
    let correction: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await callFireworks({
          model,
          messages: explainMessages(report, correction),
          maxTokens: 350,
          timeoutMs: 15000,
        });
        const text = res.content.trim();
        const bad = fabricatedNumbers(text, report);
        if (text && bad.length === 0) {
          return Response.json({
            text,
            model: res.model,
            ms: res.ms,
            source: "model",
            retries,
          });
        }
        retries++;
        correction = correctionMessage(bad.length ? bad : ["(texto vacío)"], report.lang);
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
        break;
      }
    }
  }
  return Response.json({
    text: template,
    model: "plantilla del motor",
    ms: Date.now() - t0,
    source: "template",
    retries,
    error: lastError || undefined,
  });
}
