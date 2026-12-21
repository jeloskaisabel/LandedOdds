import type { SimOutputs } from "../engine";
import { AdvancedDetail } from "@/components/blocks/simulator/AdvancedDetail";
import { Drivers } from "@/components/blocks/simulator/Drivers";
import { OutcomeHistogram } from "@/components/blocks/simulator/OutcomeHistogram";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Lang, Strings } from "./i18n";

/**
 * Detail tabs below the live builder: histogram, drivers and the advanced
 * readings. The cost list and the AI advisor live in the bento above.
 */
export function DetailTabs({
  out,
  strings,
  lang,
}: {
  out: SimOutputs;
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
          <TabsTrigger value="advanced">{r.tabs.advanced}</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="distribution" className="mt-0">
        <OutcomeHistogram out={out} strings={strings} lang={lang} />
      </TabsContent>
      <TabsContent value="drivers" className="mt-0">
        <Drivers out={out} strings={strings} lang={lang} />
      </TabsContent>
      <TabsContent value="advanced" className="mt-0">
        <AdvancedDetail out={out} strings={strings} lang={lang} />
      </TabsContent>
    </Tabs>
  );
}
