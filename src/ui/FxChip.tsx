import { useEffect, useState } from "react";

import { fetchFx, FX_FALLBACK, type FxRate } from "./fx";
import { fill, type Lang, type Strings } from "./i18n";
import { fxRate, shortDate } from "./format";

/**
 * Slim header chip with the official BCB dollar rate: "Dólar 11,74 · BCB 20/12/2026".
 * Reads /api/fx once on mount; falls back to data/fx.json's rate and date.
 * Pulses subtly once when the rate arrives (disabled for reduced motion).
 */
export function FxChip({ lang, strings }: { lang: Lang; strings: Strings }) {
  const [fx, setFx] = useState<FxRate | null>(null);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    let alive = true;
    void fetchFx().then((r) => {
      if (!alive) return;
      setFx(r);
      setPulse(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!pulse) return;
    const id = window.setTimeout(() => setPulse(false), 800);
    return () => window.clearTimeout(id);
  }, [pulse]);

  const rate = fx ?? FX_FALLBACK;
  const label = fill(strings.fx.chip, {
    rate: fxRate(rate.rate, lang),
    date: shortDate(rate.rate_date, lang),
  });

  return (
    <span
      className={`inline-flex items-center rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[0.6875rem] tabular-nums text-foreground transition-colors duration-200 sm:text-xs ${
        pulse ? "fx-chip-pulse" : ""
      } ${fx ? "" : "opacity-70"}`}
      title={rate.stale ? strings.fx.staleNote : strings.fx.liveNote}
      aria-live="polite"
      data-fx-stale={rate.stale ? "true" : "false"}
    >
      {fx ? label : strings.fx.loading}
    </span>
  );
}
