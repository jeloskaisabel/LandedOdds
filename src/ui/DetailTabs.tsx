import type { SimOutputs } from "../engine";
import type { ReportJson } from "../ai/guard";
import { AdvancedDetail } from "@/components/blocks/simulator/AdvancedDetail";
import { AiReportCard } from "@/components/blocks/simulator/AiReportCard";
import { CostManifest } from "@/components/blocks/simulator/CostManifest";
import { Drivers } from "@/components/blocks/simulator/Drivers";
import { OutcomeHistogram } from "@/components/blocks/simulator/OutcomeHistogram";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Lang, Strings } from "./i18n";
import type { Manifest } from "./manifest";
import type { Plan } from "./plan";

/** Detail tabs below the live builder: manifest waterfall, histogram, drivers, AI report, advanced. */
export function DetailTabs({
  out,
  manifest,
  plan,
  report,
  strings,
  lang,
}: {
  out: SimOutputs;
  manifest: Manifest;
  plan: Plan;
  report: ReportJson;
  strings: Strings;
  lang: Lang;
}) {
  const r = strings.results;
  const gaRatePct = Math.round((plan.benefit ? plan.gaRate : plan.nominalGaRate) * 100);
  const gaDecree = plan.benefit ? plan.benefit.decree : strings.sources.ds5646;

  return (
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
        <CostManifest
          manifest={manifest}
          strings={strings}
          lang={lang}
          gaRatePct={gaRatePct}
          gaDecree={gaDecree}
        />
      </TabsContent>
      <TabsContent value="distribution" className="mt-0">
        <OutcomeHistogram out={out} strings={strings} lang={lang} />
      </TabsContent>
      <TabsContent value="drivers" className="mt-0">
        <Drivers out={out} strings={strings} lang={lang} />
      </TabsContent>
      <TabsContent value="report" className="mt-0">
        <AiReportCard strings={strings} report={report} />
      </TabsContent>
      <TabsContent value="advanced" className="mt-0">
        <AdvancedDetail out={out} strings={strings} lang={lang} />
      </TabsContent>
    </Tabs>
  );
}
