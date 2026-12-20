import { useCallback, useEffect, useState } from "react";
import { Copy, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { templateReport, type ReportJson } from "@/ai/guard";
import type { Strings } from "@/ui/i18n";

interface ReportState {
  text: string;
  model: string;
  ms: number;
  source: "model" | "template";
  offline?: boolean;
}

const EXPLAIN_TIMEOUT_MS = 8000;

/**
 * The plain-language report. /api/explain writes it from the engine JSON
 * only; the badge shows the model name and response time in ms. If the API
 * is down, the same engine-only template is rendered locally, so the flow
 * always finishes.
 */
export function AiReportCard({ strings, report }: { strings: Strings; report: ReportJson }) {
  const t = strings.results.ai;
  const [state, setState] = useState<ReportState | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const key = JSON.stringify(report);

  const run = useCallback(async () => {
    setLoading(true);
    setCopied(false);
    const t0 = performance.now();
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), EXPLAIN_TIMEOUT_MS);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as ReportState;
      setState(data);
    } catch {
      setState({
        text: templateReport(report),
        model: strings.results.ai.templateModel,
        ms: Math.round(performance.now() - t0),
        source: "template",
        offline: true,
      });
    } finally {
      globalThis.clearTimeout(timer);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    void run();
  }, [run]);

  const copy = async () => {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(state.text);
      setCopied(true);
    } catch {
      // clipboard blocked: ignore
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">{t.heading}</CardTitle>
        <Badge variant="warning">
          <Zap className="size-3" aria-hidden />
          {state ? `${state.model} · ${state.ms} ms` : t.badge}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {loading ? (
          <div className="flex flex-col gap-2" aria-hidden>
            <Skeleton className="h-4 w-full bg-muted" />
            <Skeleton className="h-4 w-[92%] bg-muted" />
            <Skeleton className="h-4 w-[75%] bg-muted" />
          </div>
        ) : state ? (
          <p className="text-sm leading-relaxed text-foreground">{state.text}</p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {state?.source === "template" ? t.templateNote : t.note}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="w-fit" onClick={copy} disabled={!state}>
            <Copy className="size-3.5" aria-hidden />
            {copied ? t.copied : t.copy}
          </Button>
          <Button variant="ghost" size="sm" className="w-fit" onClick={() => void run()}>
            {t.retry}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
