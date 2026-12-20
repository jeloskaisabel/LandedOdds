import { useEffect, useRef, useState } from "react";

import { FX_FALLBACK, type FxRate } from "./fx";
import { fill, type Lang, type Strings } from "./i18n";
import { fxRate, shortDate } from "./format";

/**
 * Slim header chip with the official BCB dollar rate.
 * Live rate: "Dólar BCB 11,74 · hoy". Fallback: "Dólar BCB 11,96 · 02/12/2026".
 * Pulses subtly once when the rate arrives (disabled for reduced motion).
 */
export function FxChip({
  lang,
  strings,
  fx,
}: {
  lang: Lang;
  strings: Strings;
  fx: FxRate | null;
}) {
  const [pulse, setPulse] = useState(false);
  const hadRate = useRef(false);

  useEffect(() => {
    if (fx && !hadRate.current) {
      hadRate.current = true;
      setPulse(true);
    }
  }, [fx]);

  useEffect(() => {
    if (!pulse) return;
    const id = window.setTimeout(() => setPulse(false), 800);
    return () => window.clearTimeout(id);
  }, [pulse]);

  const rate = fx ?? FX_FALLBACK;
  const label = fx
    ? fill(rate.stale ? strings.fx.chipFallback : strings.fx.chipLive, {
        rate: fxRate(rate.rate, lang),
        date: shortDate(rate.rate_date, lang),
      })
    : strings.fx.loading;

  return (
    <span
      className={`inline-flex items-center rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[0.6875rem] tabular-nums text-foreground transition-colors duration-200 sm:text-xs ${
        pulse ? "fx-chip-pulse" : ""
      } ${fx ? "" : "opacity-70"}`}
      title={rate.stale ? strings.fx.staleNote : strings.fx.liveNote}
      aria-live="polite"
      data-fx-stale={rate.stale ? "true" : "false"}
    >
      {label}
    </span>
  );
}
