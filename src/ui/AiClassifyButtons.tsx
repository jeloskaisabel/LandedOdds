import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryById } from "../data";
import { parseListingOffline, type ClassifyResult } from "../ai/classify";
import { applyCategory, withAutoSale, type FormState } from "./form";
import { fill, type Strings } from "./i18n";
import type { LastEdit } from "./live";

const TEXT_TIMEOUT_MS = 8000;
/** Vision reading takes ~14 s (kimi-k3), so the screenshot call gets a longer timeout. */
const IMAGE_TIMEOUT_MS = 25000;

type AiState =
  | { state: "idle" }
  | { state: "working"; kind: "text" | "image" }
  | {
      state: "done";
      model: string;
      ms: number;
      confidence: number;
      question: string | null;
      offline: boolean;
    }
  | { state: "error"; error: string };

const round2 = (v: number) => Math.round(v * 100) / 100;

/** "Analizar con IA" + screenshot upload. Falls back to the local parser when the API is down. */
export function AiClassifyButtons({
  form,
  onFormChange,
  strings,
}: {
  form: FormState;
  onFormChange: (next: FormState, meta: LastEdit | null, phase?: "scrub" | "commit") => void;
  strings: Strings;
}) {
  const t = strings.form.q1;
  const [ai, setAi] = useState<AiState>({ state: "idle" });

  const applyClassify = (r: ClassifyResult) => {
    const nextCat = r.category ? categoryById(r.category) : undefined;
    let f = nextCat ? applyCategory(form, nextCat) : form;
    const mid = r.fobUsd.min > 0 ? round2((r.fobUsd.min + r.fobUsd.max) / 2) : f.fobMode;
    const units = r.units ?? (r.unitsSuggested || f.units);
    f = {
      ...f,
      productText: r.productName || f.productText,
      productShort: r.productName || f.productShort,
      productReady: true,
      units,
      moq: r.moq || f.moq,
      fobMin: r.fobUsd.min > 0 ? r.fobUsd.min : f.fobMin,
      fobMode: mid,
      fobMax: r.fobUsd.max > 0 ? r.fobUsd.max : f.fobMax,
      fobSource: r.fobUsd.min > 0 ? "alibaba" : f.fobSource,
    };
    // Sale price from the user's own text ("a 100 bs") → use it. If the text
    // does not say it, leave the chip empty: no verdict until the user fills it.
    if (r.salePriceBs !== null && r.salePriceBs !== undefined && r.salePriceBs > 0) {
      f = { ...withAutoSale(f, r.salePriceBs), saleFromText: true };
    } else {
      f = { ...f, saleMode: 0, saleMin: 0, saleMax: 0, saleFromText: false };
    }
    // No capital in the text → assume FOB total × 2 (marked as an assumption).
    f = { ...f, capitalUsd: r.capitalUsd ?? Math.round(units * f.fobMode * 2) };
    onFormChange(f, null);
    setAi({
      state: "done",
      model: r.model,
      ms: r.ms,
      confidence: r.confidence,
      question: r.question,
      offline: r.source === "offline",
    });
  };

  const analyze = async (payload: { text?: string; imageBase64?: string; mime?: string }) => {
    const kind: "text" | "image" = payload.imageBase64 ? "image" : "text";
    setAi({ state: "working", kind });
    const controller = new AbortController();
    const timer = globalThis.setTimeout(
      () => controller.abort(),
      kind === "image" ? IMAGE_TIMEOUT_MS : TEXT_TIMEOUT_MS,
    );
    try {
      const res = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = (await res.json()) as Partial<ClassifyResult> & {
        error?: string;
        message?: string;
      };
      if (!res.ok || data.error || !data.productName) {
        if (payload.text && !payload.imageBase64) {
          applyClassify(parseListingOffline(payload.text));
          return;
        }
        setAi({ state: "error", error: data.message ?? t.aiFailed });
        return;
      }
      applyClassify(data as ClassifyResult);
    } catch {
      if (payload.text && !payload.imageBase64) {
        applyClassify(parseListingOffline(payload.text));
        return;
      }
      setAi({ state: "error", error: t.aiFailed });
    } finally {
      globalThis.clearTimeout(timer);
    }
  };

  const onScreenshot = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const b64 = String(reader.result).split(",")[1] ?? "";
      void analyze({ imageBase64: b64, mime: file.type || "image/png" });
    };
    reader.readAsDataURL(file);
  };

  const workingKind = ai.state === "working" ? ai.kind : null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!form.productText.trim() || workingKind !== null}
          onClick={() => void analyze({ text: form.productText })}
        >
          {workingKind === "image"
            ? t.aiReadingImage
            : workingKind === "text"
              ? t.aiWorking
              : t.aiAnalyze}
        </Button>
        <label className="inline-flex h-8 cursor-pointer items-center rounded-[var(--radius-md)] border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-accent">
          {t.aiUpload}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => onScreenshot(e.target.files?.[0])}
          />
        </label>
      </div>
      {workingKind === "image" ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-(--field) px-3 py-2"
        >
          <p className="text-xs font-medium text-foreground">{t.aiReadingImage}</p>
          <Skeleton className="h-3 w-full bg-muted" />
          <Skeleton className="h-3 w-[80%] bg-muted" />
          <Skeleton className="h-3 w-[55%] bg-muted" />
        </div>
      ) : null}
      {ai.state === "done" ? (
        <div className="rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-xs leading-relaxed text-foreground">
          <p className="font-mono">
            {ai.model} · {ai.ms} ms ·{" "}
            {fill(t.aiConfidence, { pct: Math.round(ai.confidence * 100) })}
          </p>
          <p>{ai.offline ? t.aiOfflineNote : t.aiApplied}</p>
          {ai.question ? (
            <p className="text-warning-text">{fill(t.aiQuestionLabel, { q: ai.question })}</p>
          ) : null}
        </div>
      ) : null}
      {ai.state === "error" ? (
        <p role="alert" className="text-xs font-medium text-destructive-text">
          {ai.error}
        </p>
      ) : null}
    </div>
  );
}
