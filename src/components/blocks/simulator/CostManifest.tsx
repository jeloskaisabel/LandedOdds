import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip as UiTooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { bs, usd } from "@/ui/format";
import { fill, type Lang, type Strings } from "@/ui/i18n";
import type { Manifest, ManifestKey } from "@/ui/manifest";
import { prefersReducedMotion } from "@/ui/motion";

/**
 * The cost manifest: numbered line items with hairline rules, monospace
 * labels and a double-underlined total — next to a waterfall that adds every
 * leg of the trip to La Paz.
 */
export function CostManifest({
  manifest,
  strings,
  lang,
  gaRatePct,
  gaDecree,
}: {
  manifest: Manifest;
  strings: Strings;
  lang: Lang;
  gaRatePct: number;
  gaDecree: string;
}) {
  const t = strings.results.manifest;
  const m = strings.results.manifest as Record<ManifestKey, string> & typeof t;
  const reduced = prefersReducedMotion();

  const axis = t.axis as Record<ManifestKey, string> & { landed: string };
  const waterfall = manifest.lines.map((l) => ({
    name: axis[l.key],
    base: l.cumulativeUsd - l.amountUsd,
    value: l.amountUsd,
    total: l.cumulativeUsd,
  }));
  waterfall.push({
    name: axis.landed,
    base: 0,
    value: manifest.landedUsd,
    total: manifest.landedUsd,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.heading}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <table className="w-full text-sm">
          <tbody>
            {manifest.lines.map((l, i) => (
              <tr
                key={l.key}
                className="manifest-line-in border-b border-border/70"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                <td className="py-2 pr-2 font-mono text-xs text-muted-foreground">{l.no}</td>
                <td className="py-2">
                  <UiTooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help font-mono text-xs font-medium text-foreground underline decoration-border decoration-dotted underline-offset-4">
                        {m[l.key]}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      {fill((t.tips as Record<ManifestKey, string>)[l.key], {
                        units: String(manifest.units),
                        rate: String(gaRatePct),
                        decree: gaDecree,
                      })}
                    </TooltipContent>
                  </UiTooltip>
                </td>
                <td className="py-2 text-right font-mono tabular-nums text-foreground">
                  {usd(l.amountUsd, lang)}
                </td>
              </tr>
            ))}
            <tr className="manifest-line-in" style={{ animationDelay: `${manifest.lines.length * 30}ms` }}>
              <td className="pt-3" />
              <td className="rule-double pt-3 font-mono text-xs font-bold text-foreground">
                {m.landed}
              </td>
              <td className="rule-double pt-3 text-right font-mono font-bold tabular-nums text-foreground">
                {usd(manifest.landedUsd, lang)}
              </td>
            </tr>
          </tbody>
        </table>

        <p className="text-sm text-muted-foreground">
          {t.landedBs}: <span className="font-mono font-semibold tabular-nums text-foreground">{bs(manifest.landedBs, lang)}</span>{" "}
          · {bs(manifest.perUnitBs, lang)} {t.perUnit}
        </p>

        <div
          role="img"
          aria-label={t.heading}
          className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:overflow-visible sm:px-0"
        >
          <div className="min-w-[460px] sm:min-w-0">
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={waterfall} margin={{ top: 22, right: 4, bottom: 0, left: 4 }}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                stroke="var(--border)"
                tickLine={false}
                interval={0}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "var(--accent)" }}
                formatter={(_v, _n, item) => {
                  const d = item.payload as { value: number; total: number };
                  return [
                    `${usd(d.value, lang)} · Σ ${usd(d.total, lang)}`,
                    lang === "es" ? "paso" : "step",
                  ];
                }}
                contentStyle={{
                  background: "var(--popover)",
                  color: "var(--popover-foreground)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
              <Bar dataKey="value" stackId="w" isAnimationActive={!reduced} animationDuration={400}>
                <LabelList
                  dataKey="value"
                  position="top"
                  content={(props) => {
                    const { x, y, width, value } = props as {
                      x?: number;
                      y?: number;
                      width?: number;
                      value?: number;
                    };
                    if (typeof value !== "number" || x === undefined || y === undefined) return null;
                    return (
                      <text
                        x={x + (width ?? 0) / 2}
                        y={y - 5}
                        textAnchor="middle"
                        className="font-mono text-[9px] tabular-nums sm:text-[10px]"
                        style={{ fill: "var(--foreground)" }}
                      >
                        {usd(value, lang).replace(" ", "\u00A0")}
                      </text>
                    );
                  }}
                />
                {waterfall.map((_d, i) => (
                  <Cell
                    key={i}
                    fill={i === waterfall.length - 1 ? "var(--primary)" : "var(--foreground)"}
                    fillOpacity={i === waterfall.length - 1 ? 1 : 0.82}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          </div>
        </div>

        <p className="border-t border-border pt-3 text-sm text-muted-foreground">
          {t.sale}: <span className="font-mono font-semibold tabular-nums text-foreground">{bs(manifest.saleBs, lang)}</span>{" "}
          · {t.saleBs}
        </p>
      </CardContent>
    </Card>
  );
}
