import type { SimOutputs } from "../engine";
import type { ReportJson } from "../ai/guard";
import { AdvancedDetail } from "@/components/blocks/simulator/AdvancedDetail";
import { AiReportCard } from "@/components/blocks/simulator/AiReportCard";
import { Drivers } from "@/components/blocks/simulator/Drivers";
import { OutcomeHistogram } from "@/components/blocks/simulator/OutcomeHistogram";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Lang, Strings } from "./i18n";

/**
 * Detail tabs below the live builder: histogram, drivers, AI report and the
 * advanced readings. The cost list lives once, in the bento above.
 */
export function DetailTabs({
  out,
  report,
  strings,
  lang,
}: {
  out: SimOutputs;
  report: ReportJson;
  strings: Strings;
  lang: Lang;
}) {
  const r = strings.results;

  return (
    <Tabs defaultValue="distribution" className="flex flex-col gap-4">
      <div
        role="presentation"
        className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0"
      >
        <TabsList aria-label={r.tabsLabel} className="w-max">
          <TabsTrigger value="distribution">{r.tabs.distribution}</TabsTrigger>
          <TabsTrigger value="drivers">{r.tabs.drivers}</TabsTrigger>
          <TabsTrigger value="report">{r.tabs.report}</TabsTrigger>
          <TabsTrigger value="advanced">{r.tabs.advanced}</TabsTrigger>
        </TabsList>
      </div>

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
