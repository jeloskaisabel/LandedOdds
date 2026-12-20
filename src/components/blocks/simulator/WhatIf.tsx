import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { num } from "@/ui/format";
import { fill, type Lang, type Strings } from "@/ui/i18n";

export interface WhatIf {
  /** Extra Bs per USD on the exchange rate at payment. */
  fxDelta: number;
  /** Discount on the sale price, in percent. */
  discountPct: number;
}

export const NO_WHAT_IF: WhatIf = { fxDelta: 0, discountPct: 0 };

/**
 * What-if sliders under the verdict. Each change re-runs the engine live on
 * the last inputs; no number is computed here.
 */
export function WhatIfCard({
  value,
  onChange,
  strings,
  lang,
}: {
  value: WhatIf;
  onChange: (w: WhatIf) => void;
  strings: Strings;
  lang: Lang;
}) {
  const t = strings.results.whatIf;
  const changed = value.fxDelta !== 0 || value.discountPct !== 0;
  const fxLabel = value.fxDelta === 0 ? t.same : fill(t.fxValue, { v: num(value.fxDelta, lang, 1) });
  const saleLabel =
    value.discountPct === 0 ? t.same : fill(t.saleValue, { v: num(value.discountPct, lang, 0) });

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-foreground">{t.heading}</h3>
            <p className="text-xs leading-snug text-muted-foreground">{t.hint}</p>
          </div>
          {changed ? (
            <Button variant="ghost" size="sm" onClick={() => onChange(NO_WHAT_IF)}>
              <RotateCcw className="size-3.5" aria-hidden />
              {t.reset}
            </Button>
          ) : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="flex items-baseline justify-between gap-2 text-sm font-medium text-foreground">
              {t.fx}
              <span
                className={`font-mono text-xs tabular-nums ${
                  value.fxDelta === 0 ? "text-muted-foreground" : "text-primary-text"
                }`}
              >
                {fxLabel}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={3}
              step={0.1}
              value={value.fxDelta}
              onChange={(e) => onChange({ ...value, fxDelta: Number(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-[var(--primary)]"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="flex items-baseline justify-between gap-2 text-sm font-medium text-foreground">
              {t.sale}
              <span
                className={`font-mono text-xs tabular-nums ${
                  value.discountPct === 0 ? "text-muted-foreground" : "text-primary-text"
                }`}
              >
                {saleLabel}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={value.discountPct}
              onChange={(e) => onChange({ ...value, discountPct: Number(e.target.value) })}
              className="h-2 w-full cursor-pointer accent-[var(--primary)]"
            />
          </label>
        </div>
      </CardContent>
    </Card>
  );
}
