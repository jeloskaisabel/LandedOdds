import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SimOutputs } from "@/engine";
import { pct } from "@/ui/format";
import type { Lang, Strings } from "@/ui/i18n";
import { prefersReducedMotion } from "@/ui/motion";

function niceTicks(min: number, max: number, target = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const raw = (max - min) / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) ticks.push(Number(v.toPrecision(12)));
  return ticks;
}

/** The histogram of outcomes: loss zone red, profit zone green, line at 0. */
export function OutcomeHistogram({
  out,
  strings,
  lang,
}: {
  out: SimOutputs;
  strings: Strings;
  lang: Lang;
}) {
  const t = strings.results;
  const reduced = prefersReducedMotion();

  const hist = out.marginHistogram.map((b) => ({
    label: (b.x0 + b.x1) / 2,
    count: b.count,
    loss: (b.x0 + b.x1) / 2 < 0,
  }));
  const histLo = out.marginHistogram[0]?.x0 ?? 0;
  const histHi = out.marginHistogram[out.marginHistogram.length - 1]?.x1 ?? 0;
  const hasLoss = hist.some((b) => b.loss);
  const hasWin = hist.some((b) => !b.loss);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.histogram}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div role="img" aria-label={t.histogramAxis}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={hist} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <XAxis
                dataKey="label"
                tickFormatter={(v: number) => pct(v, lang, 0)}
                type="number"
                domain={[histLo, histHi]}
                ticks={niceTicks(histLo, histHi)}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                stroke="var(--border)"
                tickLine={false}
              />
              <YAxis hide />
              <Tooltip
                formatter={(v) => [String(v), lang === "es" ? "escenarios" : "scenarios"]}
                labelFormatter={(v) => `${t.histogramAxis}: ${pct(Number(v), lang, 1)}`}
                contentStyle={{
                  background: "var(--popover)",
                  color: "var(--popover-foreground)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                  fontSize: 12,
                }}
                cursor={{ fill: "var(--accent)" }}
              />
              <ReferenceLine x={0} stroke="var(--foreground)" strokeWidth={1} />
              <Bar dataKey="count" isAnimationActive={!reduced} animationDuration={400}>
                {hist.map((b, i) => (
                  <Cell key={i} fill={b.loss ? "var(--destructive)" : "var(--success)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="flex items-center justify-between text-xs font-medium" aria-hidden>
          {hasLoss ? (
            <span className="text-destructive-text">◂ {t.lose}</span>
          ) : (
            <span />
          )}
          {hasWin ? <span className="text-success-text">{t.win} ▸</span> : <span />}
        </p>
      </CardContent>
    </Card>
  );
}
