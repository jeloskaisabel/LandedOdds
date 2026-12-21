import { serverEnv } from "../src/ai/classify.js";

export interface ChatMessage {
  role: "system" | "user";
  /** Plain string or OpenAI-style content parts (vision). */
  content: string | Array<Record<string, unknown>>;
}

export const FIREWORKS_URL = "https://api.fireworks.ai/inference/v1/chat/completions";

export function hasFireworksKey(): boolean {
  return Boolean(serverEnv("FIREWORKS_API_KEY"));
}

/** Call a Fireworks open model (OpenAI-compatible). Returns the text and latency. */
export async function callFireworks(args: {
  model: string;
  messages: ChatMessage[];
  responseFormat?: unknown;
  maxTokens?: number;
  timeoutMs?: number;
  /** DeepSeek reasoning models: "none" skips hidden reasoning so short JSON answers don't run out of tokens. */
  reasoningEffort?: "none" | "low" | "medium" | "high";
}): Promise<{ content: string; model: string; ms: number }> {
  const key = serverEnv("FIREWORKS_API_KEY");
  if (!key) throw new Error("no-key");
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), args.timeoutMs ?? 20000);
  try {
    const res = await fetch(FIREWORKS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: args.model,
        messages: args.messages,
        max_tokens: args.maxTokens ?? 400,
        temperature: 0.2,
        ...(args.reasoningEffort ? { reasoning_effort: args.reasoningEffort } : {}),
        ...(args.responseFormat ? { response_format: args.responseFormat } : {}),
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
