import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { pct, pts } from "@/ui/format";
import type { Lang, Strings } from "@/ui/i18n";

/**
 * "What you thought vs what you actually make": two big bars side by side,
 * naive margin against the real median, with the gap in points highlighted.
 * This is the product's key number.
 */
export function NaiveVsReal({
  naivePct,
  realP50,
  realP10,
  realP90,
  strings,
  lang,
}: {
  naivePct: number;
  realP50: number;
  realP10: number;
  realP90: number;
  strings: Strings;
  lang: Lang;
}) {
  const t = strings.results.naiveReal;
  const scale = Math.max(Math.abs(naivePct), Math.abs(realP50), 0.05);
  const naiveWidth = `${Math.min(Math.abs(naivePct) / scale, 1) * 100}%`;
  const realWidth = `${Math.min(Math.abs(realP50) / scale, 1) * 100}%`;
  const gap = realP50 - naivePct;

  const bar = (
    label: string,
    width: string,
    value: number,
    fill: string,
    note?: string,
  ) => (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="font-mono text-lg font-semibold tabular-nums text-foreground">
          {pct(value, lang)}
        </span>
      </div>
      <div
        className="h-5 w-full rounded-[var(--radius-sm)] bg-(--field) shadow-(--field-edge)"
        role="presentation"
      >
        <div className={`h-full rounded-[var(--radius-sm)] ${fill}`} style={{ width }} />
      </div>
      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.heading}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {bar(t.naive, naiveWidth, naivePct, "bg-foreground/80", t.naiveFormula)}
        {bar(
          t.real,
          realWidth,
          realP50,
          realP50 >= 0 ? "bg-success" : "bg-destructive",
          `p10 ${pct(realP10, lang)} · p90 ${pct(realP90, lang)}`,
        )}
        <p className="flex items-center gap-2 border-t border-border pt-3 text-sm text-foreground">
          <span className="font-mono font-semibold tabular-nums text-primary-text">
            {pts(gap * 100, lang)}
          </span>
          <span className="text-muted-foreground">{t.gap}</span>
        </p>
      </CardContent>
    </Card>
  );
}
