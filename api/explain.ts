import {
  correctionMessage,
  explainMessages,
  fabricatedNumbers,
  modelReport,
  templateReport,
  type ReportJson,
} from "../src/ai/guard.js";
import { EXPLAIN_FALLBACK_MODEL, EXPLAIN_MODEL, serverEnv } from "../src/ai/classify.js";
import { callFireworks, FIREWORKS_URL, hasFireworksKey } from "./_fireworks.js";

/**
 * DeepSeek Ultra-fast is a reasoning model: with reasoning on, a short report
 * spends its whole token budget on hidden reasoning and returns empty content
 * (finish_reason "length") after ~1.5 s. `reasoning_effort: "none"` skips that
 * pass, so the same report comes back in ~0.5 s.
 */
async function callDeepseekNoThinking(args: {
  model: string;
  messages: ReturnType<typeof explainMessages>;
  maxTokens: number;
  timeoutMs: number;
}): Promise<{ content: string; model: string; ms: number }> {
  const key = serverEnv("FIREWORKS_API_KEY");
  if (!key) throw new Error("no-key");
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), args.timeoutMs);
  try {
    const res = await fetch(FIREWORKS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: args.model,
        messages: args.messages,
        max_tokens: args.maxTokens,
        temperature: 0.2,
        reasoning_effort: "none",
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`fireworks ${res.status}`);
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    const content = Array.isArray(raw)
      ? raw.map((p) => (typeof p === "string" ? p : String((p as { text?: string }).text ?? ""))).join("")
      : String(raw ?? "");
    return { content, model: args.model, ms: Date.now() - t0 };
  } finally {
    clearTimeout(timer);
  }
}

async function callExplainModel(args: {
  model: string;
  messages: ReturnType<typeof explainMessages>;
  maxTokens: number;
  timeoutMs: number;
}): Promise<{ content: string; model: string; ms: number }> {
  if (/deepseek/i.test(args.model)) return callDeepseekNoThinking(args);
  return callFireworks(args);
}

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

  // The prompt carries the UI-rounded report; the guard accepts both the raw
  // engine numbers and the rounded ones (a token may equal a value rounded to 0–2 decimals).
  const allowedJson = [report, modelReport(report)];
  let retries = 0;
  let lastError = "";
  for (const model of [EXPLAIN_MODEL, EXPLAIN_FALLBACK_MODEL]) {
    let correction: string | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await callExplainModel({
          model,
          messages: explainMessages(report, correction),
          maxTokens: 400,
          timeoutMs: 8000,
        });
        const text = res.content.trim();
        const bad = fabricatedNumbers(text, allowedJson);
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
