import { useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { bs, usd } from "@/ui/format";
import { fill, type Lang, type Strings } from "@/ui/i18n";
import type { Manifest, ManifestKey } from "@/ui/manifest";
import type { Plan } from "@/ui/plan";
import type { FobSource } from "@/ui/form";

/**
 * Bento cost list: every line has a source tag (Alibaba · BCB hoy · DS 5646 ·
 * supuesto) and a "¿por qué?" that opens the plain explanation inline under
 * that line. All amounts come from the engine-built manifest.
 */
export function CostList({
  manifest,
  plan,
  strings,
  lang,
  fobSource,
  fxLabel,
}: {
  manifest: Manifest;
  plan: Plan;
  strings: Strings;
  lang: Lang;
  fobSource: FobSource;
  fxLabel: string;
}) {
  const t = strings.results.manifest;
  const s = strings.sources;
  const [open, setOpen] = useState<ManifestKey | null>(null);
  const gaDecree = plan.benefit ? plan.benefit.decree : s.ds5646;
  const gaRatePct = Math.round((plan.benefit ? plan.gaRate : plan.nominalGaRate) * 100);

  const sourceFor = (key: ManifestKey): string => {
    if (key === "fob") return s[fobSource];
    if (key === "ga") return gaDecree;
    return s.assumption;
  };

  const whyFor = (key: ManifestKey): string =>
    fill((t.tips as Record<ManifestKey, string>)[key], {
      units: String(manifest.units),
      rate: String(gaRatePct),
      decree: gaDecree,
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.heading}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="flex flex-col">
          {manifest.lines.map((l) => {
            const isOpen = open === l.key;
            return (
              <li key={l.key} className="border-b border-border/70 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-mono text-xs text-muted-foreground">{l.no}</span>
                    <span className="font-mono text-xs font-medium text-foreground">
                      {t[l.key]}
                    </span>
                    <span className="rounded-[var(--radius-sm)] border border-border px-1 py-0.5 font-mono text-[0.5625rem] uppercase tracking-wide text-muted-foreground">
                      {sourceFor(l.key)}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-sm tabular-nums text-foreground">
                      {usd(l.amountUsd, lang)}
                    </span>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-label={`${t.why} ${t[l.key]}`}
                      onClick={() => setOpen(isOpen ? null : l.key)}
                      className="font-mono text-[0.625rem] text-primary-text underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {isOpen ? t.whyClose : t.why}
                    </button>
                  </div>
                </div>
                {isOpen ? (
                  <p className="mt-1 pl-6 text-xs leading-relaxed text-muted-foreground">
                    {whyFor(l.key)}
                  </p>
                ) : null}
              </li>
            );
          })}
          <li className="rule-double mt-1 flex items-baseline justify-between gap-2 pt-2">
            <span className="font-mono text-xs font-bold text-foreground">{t.landed}</span>
            <span className="font-mono font-bold tabular-nums text-foreground">
              {usd(manifest.landedUsd, lang)}
            </span>
          </li>
        </ul>

        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
          <p className="flex flex-wrap items-baseline gap-1.5">
            <span>{t.landedBs}:</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {bs(manifest.landedBs, lang)}
            </span>
            <span className="rounded-[var(--radius-sm)] border border-border px-1 py-0.5 font-mono text-[0.5625rem] uppercase tracking-wide">
              {fxLabel}
            </span>
            <span>
              · {bs(manifest.perUnitBs, lang)} {t.perUnit}
            </span>
          </p>
          <p>
            {t.sale}:{" "}
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {bs(manifest.saleBs, lang)}
            </span>{" "}
            · {t.saleBs}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
