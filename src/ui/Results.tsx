import type { SimOutputs } from "../engine";
import type { Manifest } from "./manifest";
import type { Lang, Strings } from "./i18n";
import { fill } from "./i18n";
import { AiReportCard } from "@/components/blocks/simulator/AiReportCard";
import { CostManifest } from "@/components/blocks/simulator/CostManifest";
import { Drivers } from "@/components/blocks/simulator/Drivers";
import { NaiveVsReal } from "@/components/blocks/simulator/NaiveVsReal";
import { OutcomeHistogram } from "@/components/blocks/simulator/OutcomeHistogram";
import { VerdictCard } from "@/components/blocks/simulator/VerdictCard";

/** The right column: verdict first, then every reading of the engine's JSON. */
export function Results({
  out,
  manifest,
  strings,
  lang,
  targetPct,
}: {
  out: SimOutputs;
  manifest: Manifest;
  strings: Strings;
  lang: Lang;
  targetPct: number;
}) {
  const r = strings.results;

  return (
    <div className="flex flex-col gap-6">
      <VerdictCard out={out} strings={strings} lang={lang} targetPct={targetPct} />

      <NaiveVsReal
        naivePct={out.naiveMarginPct}
        realP50={out.realMargin.p50}
        realP10={out.realMargin.p10}
        realP90={out.realMargin.p90}
        strings={strings}
        lang={lang}
      />

      <CostManifest manifest={manifest} strings={strings} lang={lang} />

      <OutcomeHistogram out={out} strings={strings} lang={lang} />

      <Drivers out={out} strings={strings} lang={lang} />

      <AiReportCard strings={strings} />

      <p className="text-xs text-muted-foreground">
        {fill(r.source, { seed: out.seed, n: out.n.toLocaleString(lang === "es" ? "es-BO" : "en-US") })}
      </p>
    </div>
  );
}
