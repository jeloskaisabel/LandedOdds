import { CalendarCheck2, Target, TrendingDown } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import type { SimOutputs } from "@/engine";
import { num } from "@/ui/format";
import { fill, type Lang, type Strings } from "@/ui/i18n";
import { paybackSummary } from "@/ui/live";
import { prefersReducedMotion } from "@/ui/motion";

import { SplitFlapText } from "./SplitFlapText";

type Tone = "ok" | "risky" | "no";

function verdictTone(winShare: number): Tone {
  if (winShare >= 0.7) return "ok";
  if (winShare >= 0.4) return "risky";
  return "no";
}

const toneText = {
  ok: "text-success-text",
  risky: "text-warning-text",
  no: "text-destructive-text",
} as const;

const toneBorder = {
  ok: "border-success-text text-success-text",
  risky: "border-warning-text text-warning-text",
  no: "border-destructive-text text-destructive-text",
} as const;

/** A simple outlined container glyph: filled when the scenario wins, empty when it loses. */
function ContainerGlyph({ win, i, reduce }: { win: boolean; i: number; reduce: boolean }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`h-auto w-full ${win ? "text-success" : "text-destructive"}`}
      aria-hidden
      focusable="false"
    >
      <rect
        x="0.75"
        y="0.75"
        width="22.5"
        height="14.5"
        rx="1"
        fill="currentColor"
        fillOpacity={win ? 0.85 : 0}
        stroke="currentColor"
        strokeWidth="1.5"
        style={{ transition: reduce ? "none" : "fill-opacity 220ms ease" }}
      />
      {[4, 8, 12, 16, 20].map((x) => (
        <line
          key={x}
          x1={x}
          y1="2.5"
          x2={x}
          y2="13.5"
          stroke={win ? "var(--card)" : "currentColor"}
          strokeWidth="1"
          strokeOpacity={win ? 0.65 : 0.4}
        />
      ))}
      <title>{String(i + 1)}</title>
    </svg>
  );
}

/** The customs stamp: one bold rectangular mark, −2°, used only here. */
function Stamp({ label, tone }: { label: string; tone: Tone }) {
  return (
    <div
      key={tone}
      className={`stamp-in pointer-events-none absolute -top-3 right-4 z-10 rotate-[-2deg] select-none rounded-[var(--radius-sm)] border-[3px] px-3 py-1 font-mono text-sm font-bold uppercase tracking-wide ${toneBorder[tone]}`}
      style={{ boxShadow: "var(--stamp-shadow)" }}
    >
      {label}
    </div>
  );
}

/**
 * The verdict card — the star of the demo. Split-flap number, ten container
 * glyphs, the customs stamp and the payback line, all from engine numbers.
 */
export function VerdictCard({
  out,
  strings,
  lang,
  targetPct,
  alternative,
}: {
  out: SimOutputs;
  strings: Strings;
  lang: Lang;
  targetPct: number;
  /** Alternative scenario line (e.g. "Si el Gobierno lo renueva: 9 de cada 10"). */
  alternative?: string | null;
}) {
  const t = strings.results;
  const reduce = prefersReducedMotion();
  const winShare = 1 - out.probLoss;
  const wins = Math.round(winShare * 10);
  const losses = Math.round(out.probLoss * 10);
  const targetWins = Math.round(out.probTarget * 10);
  const tone = verdictTone(wins / 10);
  const payback = paybackSummary(out, lang, strings);

  return (
    <Card className="relative overflow-visible border-border bg-card pt-6">
      <Stamp key={tone} label={t.stamps[tone]} tone={tone} />

      <CardContent className="grid gap-6">
        <div className="flex flex-col gap-5">
          <div>
            <SplitFlapText
              text={`${wins}/10`}
              flipIndices={[0]}
              glyphs="0123456789"
              className="font-mono font-bold leading-none tracking-tight"
              cellClassName="rounded-[var(--radius-sm)] bg-primary text-primary-foreground px-1.5 py-0.5 text-[2.75rem] leading-none lg:text-[4rem] mx-0.5 first:ml-0 tabular-nums"
            />
            <p className="mt-3 text-base font-medium text-foreground">
              {fill(t.winSentence, { n: wins })}
            </p>
            <p className={`mt-1 text-sm font-semibold ${toneText[tone]}`}>
              {t.meanings[tone]}
            </p>
            {alternative ? (
              <p className="mt-2 text-sm font-medium text-muted-foreground">{alternative}</p>
            ) : null}
          </div>

          <div className="grid w-full max-w-[22rem] grid-cols-10 gap-1 sm:gap-1.5" aria-hidden>
            {Array.from({ length: 10 }, (_, i) => (
              <ContainerGlyph key={i} win={i < wins} i={i} reduce={reduce} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-2 border-t border-border pt-4">
            <CalendarCheck2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="flex flex-col gap-0.5">
              <p className="text-sm text-foreground">{payback.main}</p>
              {payback.never ? (
                <p className="text-xs text-muted-foreground">{payback.never}</p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-start gap-2 rounded-[var(--radius-md)] bg-(--field) p-3">
              <TrendingDown className="mt-0.5 size-4 shrink-0 text-destructive-text" aria-hidden />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{t.probLoss}</p>
                <p className="font-mono text-lg font-medium tabular-nums text-destructive-text">
                  {fill(t.ofTen, { n: losses })}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-[var(--radius-md)] bg-(--field) p-3">
              <Target className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  {fill(t.probTarget, { target: num(targetPct, lang, 0) })}
                </p>
                <p className="font-mono text-lg font-medium tabular-nums text-foreground">
                  {fill(t.ofTen, { n: targetWins })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export { verdictTone };
