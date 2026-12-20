import { motion, useReducedMotion } from "motion/react";

import type { ShippingMode } from "@/data";
import { usd } from "@/ui/format";
import type { Lang, Strings } from "@/ui/i18n";
import type { Manifest, ManifestKey } from "@/ui/manifest";

/** Total trip time on screen. DESIGN.md: ≤ 1.5 s. */
const DURATION_S = 1.4;

/**
 * The journey: the container is the character. Sea cargo travels Shanghai →
 * the selected port → La Paz; courier/air goes Shanghai → El Alto airport
 * (never via Arica). Each checkpoint stamps the cost it adds (engine manifest).
 * Under reduced motion the finished scene is shown at once.
 */
export function Journey({
  manifest,
  portLabel,
  mode,
  strings,
  lang,
}: {
  manifest: Manifest;
  portLabel: string;
  mode: ShippingMode;
  strings: Strings;
  lang: Lang;
}) {
  const reduce = useReducedMotion();
  const t = strings.results.journey;
  const isAir = mode === "courier";
  const amount = (keys: ManifestKey[]) =>
    manifest.lines.filter((l) => keys.includes(l.key)).reduce((s, l) => s + l.amountUsd, 0);

  const places = isAir
    ? [
        { at: 0, name: t.origin },
        { at: 1, name: t.airport },
      ]
    : [
        { at: 0, name: t.origin },
        { at: 0.5, name: portLabel },
        { at: 1, name: t.destination },
      ];

  const stops = isAir
    ? [
        { at: 0, label: t.china, value: amount(["fob"]) },
        { at: 0.5, label: t.air, value: amount(["freight", "insurance"]) },
        { at: 1, label: t.customs, value: amount(["ga", "iva", "fees", "transport"]) },
      ]
    : [
        { at: 0, label: t.china, value: amount(["fob"]) },
        { at: 0.5, label: t.sea, value: amount(["freight", "insurance"]) },
        { at: 0.5, label: t.customs, value: amount(["ga", "iva", "fees"]) },
        { at: 1, label: t.inland, value: amount(["transport"]) },
      ];

  const delays = isAir ? [0, 0.55, 1.1] : [0, 0.55, 0.75, DURATION_S];

  return (
    <div className="rounded-[var(--radius-lg)] border border-border bg-card px-4 pb-4 pt-5" aria-hidden>
      <div className="relative mx-4 h-28">
        <div className="absolute inset-x-0 top-9 h-px bg-border" />
        <motion.div
          className="absolute left-0 top-9 h-px origin-left bg-primary"
          initial={{ width: reduce ? "100%" : "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: reduce ? 0 : DURATION_S, ease: [0.4, 0, 0.2, 1] }}
        />

        {places.map((p) => (
          <div
            key={p.at}
            className="absolute top-[2.0625rem] flex -translate-x-1/2 flex-col items-center"
            style={{ left: `${p.at * 100}%` }}
          >
            <span className="size-2.5 rounded-full border-2 border-foreground bg-card" />
            <span className="mt-1.5 whitespace-nowrap font-mono text-[0.625rem] uppercase tracking-wide text-muted-foreground">
              {p.name}
            </span>
          </div>
        ))}

        <motion.div
          className="absolute top-3 -translate-x-1/2"
          initial={{ left: reduce ? "100%" : "0%" }}
          animate={{ left: isAir ? ["0%", "50%", "100%"] : ["0%", "50%", "50%", "100%"] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  duration: DURATION_S,
                  times: isAir ? [0, 0.5, 1] : [0, 0.4, 0.55, 1],
                  ease: "easeInOut",
                }
          }
        >
          <svg viewBox="0 0 24 16" className="h-5 w-8 text-primary">
            <rect x="0.75" y="0.75" width="22.5" height="14.5" rx="1" fill="currentColor" />
            {[4, 8, 12, 16, 20].map((x) => (
              <line key={x} x1={x} y1="2.5" x2={x} y2="13.5" stroke="white" strokeOpacity="0.55" />
            ))}
          </svg>
        </motion.div>

        <div
          className={`absolute inset-x-0 top-[4.25rem] grid gap-2 ${isAir ? "grid-cols-3" : "grid-cols-4"}`}
        >
          {stops.map((s, i) => (
            <motion.div
              key={`${s.label}-${i}`}
              className={`flex flex-col ${
                i === 0
                  ? "items-start"
                  : i === stops.length - 1
                    ? "items-end"
                    : "items-center"
              }`}
              initial={{ opacity: reduce ? 1 : 0, scale: reduce ? 1 : 1.2 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: reduce ? 0 : delays[i], duration: 0.2 }}
            >
              <span className="rotate-[-2deg] rounded-[var(--radius-sm)] border border-foreground/70 px-1.5 py-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-wide text-foreground">
                {s.label}
              </span>
              <span className="mt-1 font-mono text-xs tabular-nums text-foreground">
                +{usd(s.value, lang)}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
