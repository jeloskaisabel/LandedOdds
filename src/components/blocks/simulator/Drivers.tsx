import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SimOutputs } from "@/engine";
import { num } from "@/ui/format";
import type { Lang, Strings } from "@/ui/i18n";

/**
 * What drives the result: horizontal tornado bars with one plain sentence
 * per driver. The direction comes from the sign of the engine's Spearman
 * correlation; no number is invented here.
 */
export function Drivers({
  out,
  strings,
  lang,
}: {
  out: SimOutputs;
  strings: Strings;
  lang: Lang;
}) {
  const t = strings.results;
  const r = strings.drivers;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.drivers}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {out.drivers.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.noDrivers}</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {out.drivers.map((d, i) => {
              const up = d.spearman >= 0;
              const marginVerb = up ? t.driverUp : t.driverDown;
              const width = `${Math.min(Math.abs(d.spearman), 1) * 100}%`;
              return (
                <li key={d.factor} className="flex flex-col gap-1.5">
                  <p className="text-sm text-foreground">
                    <span className="mr-2 font-mono text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {lang === "es" ? (
                      <>
                        Cuando {r[d.factor]} sube, tu margen {marginVerb}.
                      </>
                    ) : (
                      <>
                        When {r[d.factor]} rises, your margin {marginVerb}.
                      </>
                    )}
                  </p>
                  <div className="flex items-center gap-3">
                    <div
                      className="h-2.5 flex-1 rounded-full bg-(--field) shadow-(--field-edge)"
                      role="presentation"
                    >
                      <div
                        className="h-full rounded-full bg-foreground/75"
                        style={{ width }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      ρ {d.spearman >= 0 ? "+" : ""}
                      {num(d.spearman, lang, 2)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <p className="border-t border-border pt-3 text-xs text-muted-foreground">
          {t.driversHint}
        </p>
      </CardContent>
    </Card>
  );
}
