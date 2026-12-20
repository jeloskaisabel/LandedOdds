import type { SimOutputs } from "../engine";
import type { Manifest } from "./manifest";
import type { Lang, Strings } from "./i18n";
import { fill } from "./i18n";
import { AdvancedDetail } from "@/components/blocks/simulator/AdvancedDetail";
import { AiReportCard } from "@/components/blocks/simulator/AiReportCard";
import { CostManifest } from "@/components/blocks/simulator/CostManifest";
import { Drivers } from "@/components/blocks/simulator/Drivers";
import { NaiveVsReal } from "@/components/blocks/simulator/NaiveVsReal";
import { OutcomeHistogram } from "@/components/blocks/simulator/OutcomeHistogram";
import { Journey } from "@/components/blocks/simulator/Journey";
import { VerdictCard } from "@/components/blocks/simulator/VerdictCard";
import { WhatIfCard, type WhatIf } from "@/components/blocks/simulator/WhatIf";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * The result, full width: verdict first, then the key naive-vs-real number,
 * then the detail tabs (manifest + waterfall, distribution, drivers, AI
 * report, and the advanced readings with their explanations).
 */
export function Results({
  out,
  manifest,
  strings,
  lang,
  targetPct,
  whatIf,
  onWhatIfChange,
  portLabel,
  runId,
}: {
  out: SimOutputs;
  manifest: Manifest;
  strings: Strings;
  lang: Lang;
  targetPct: number;
  whatIf: WhatIf;
  onWhatIfChange: (w: WhatIf) => void;
  portLabel: string;
  /** Changes once per simulation so the journey plays again. */
  runId: number;
}) {
  const r = strings.results;

  return (
    <div className="flex flex-col gap-6">
      <Journey key={runId} manifest={manifest} portLabel={portLabel} strings={strings} lang={lang} />

      <VerdictCard out={out} strings={strings} lang={lang} targetPct={targetPct} />

      <WhatIfCard value={whatIf} onChange={onWhatIfChange} strings={strings} lang={lang} />

      <NaiveVsReal
        naivePct={out.naiveMarginPct}
        realP50={out.realMargin.p50}
        strings={strings}
        lang={lang}
      />

      <Tabs defaultValue="costs" className="flex flex-col gap-4">
        <div
          role="presentation"
          className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0"
        >
          <TabsList aria-label={r.tabsLabel} className="w-max">
            <TabsTrigger value="costs">{r.tabs.costs}</TabsTrigger>
            <TabsTrigger value="distribution">{r.tabs.distribution}</TabsTrigger>
            <TabsTrigger value="drivers">{r.tabs.drivers}</TabsTrigger>
            <TabsTrigger value="report">{r.tabs.report}</TabsTrigger>
            <TabsTrigger value="advanced">{r.tabs.advanced}</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="costs" className="mt-0">
          <CostManifest manifest={manifest} strings={strings} lang={lang} />
        </TabsContent>
        <TabsContent value="distribution" className="mt-0">
          <OutcomeHistogram out={out} strings={strings} lang={lang} />
        </TabsContent>
        <TabsContent value="drivers" className="mt-0">
          <Drivers out={out} strings={strings} lang={lang} />
        </TabsContent>
        <TabsContent value="report" className="mt-0">
          <AiReportCard strings={strings} />
        </TabsContent>
        <TabsContent value="advanced" className="mt-0">
          <AdvancedDetail out={out} strings={strings} lang={lang} />
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground">
        {fill(r.source, { seed: out.seed, n: out.n.toLocaleString(lang === "es" ? "es-BO" : "en-US") })}
      </p>
    </div>
  );
}
