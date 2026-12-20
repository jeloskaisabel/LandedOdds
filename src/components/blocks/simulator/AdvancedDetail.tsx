import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SimOutputs } from "@/engine";
import { months, num, pct } from "@/ui/format";
import { fill, type Lang, type Strings } from "@/ui/i18n";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[var(--radius-md)] bg-(--field) p-3">
      <span className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="font-mono text-lg font-medium tabular-nums text-foreground">{value}</span>
    </div>
  );
}

/**
 * The engine's technical readings — percentiles (p10/p50/p90) and Spearman's
 * ρ per driver — kept out of the main view, with a plain explanation of what
 * each number means. Every figure comes from SimOutputs.
 */
export function AdvancedDetail({
  out,
  strings,
  lang,
}: {
  out: SimOutputs;
  strings: Strings;
  lang: Lang;
}) {
  const t = strings.results.advanced;
  const factorNames = strings.drivers as Record<string, string>;
  const paybackText = (v: number | null) =>
    v === null ? t.never : fill(strings.results.months, { n: months(v, lang) });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.heading}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <p className="text-sm text-muted-foreground">{t.intro}</p>

        <section className="flex flex-col gap-3" aria-labelledby="adv-margin">
          <h3 id="adv-margin" className="text-sm font-medium text-foreground">
            {t.marginTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Stat label={t.marginP10} value={pct(out.realMargin.p10, lang)} />
            <Stat label={t.marginP50} value={pct(out.realMargin.p50, lang)} />
            <Stat label={t.marginP90} value={pct(out.realMargin.p90, lang)} />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{t.marginExplain}</p>
        </section>

        <section className="flex flex-col gap-3 border-t border-border pt-5" aria-labelledby="adv-payback">
          <h3 id="adv-payback" className="text-sm font-medium text-foreground">
            {t.paybackTitle}
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Stat label={t.paybackP10} value={paybackText(out.paybackMonths.p10)} />
            <Stat label={t.paybackP50} value={paybackText(out.paybackMonths.p50)} />
            <Stat label={t.paybackP90} value={paybackText(out.paybackMonths.p90)} />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{t.paybackExplain}</p>
        </section>

        <section className="flex flex-col gap-3 border-t border-border pt-5" aria-labelledby="adv-rho">
          <h3 id="adv-rho" className="text-sm font-medium text-foreground">
            {t.rhoTitle}
          </h3>
          {out.drivers.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.noDrivers}</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="py-2 text-left font-mono text-xs font-medium text-muted-foreground">
                    {t.factor}
                  </th>
                  <th scope="col" className="py-2 text-right font-mono text-xs font-medium text-muted-foreground">
                    {t.rho}
                  </th>
                </tr>
              </thead>
              <tbody>
                {out.drivers.map((d) => (
                  <tr key={d.factor} className="border-b border-border/70">
                    <td className="py-2 text-foreground">{factorNames[d.factor] ?? d.factor}</td>
                    <td className="py-2 text-right font-mono tabular-nums text-foreground">
                      {d.spearman >= 0 ? "+" : ""}
                      {num(d.spearman, lang, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">{t.rhoExplain}</p>
        </section>
      </CardContent>
    </Card>
  );
}
