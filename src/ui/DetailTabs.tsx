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
      <div role="presentation" className="max-w-full">
        <TabsList
          aria-label={r.tabsLabel}
          className="grid h-auto w-full grid-cols-2 items-stretch gap-1 p-1 sm:inline-flex sm:h-8 sm:w-max sm:grid-cols-none sm:gap-0.5 sm:p-0.5"
        >
          <TabsTrigger value="distribution" className="h-8 min-w-0 px-2 text-center text-xs sm:px-3 sm:text-sm">
            {r.tabs.distribution}
          </TabsTrigger>
          <TabsTrigger value="drivers" className="h-8 min-w-0 px-2 text-center text-xs sm:px-3 sm:text-sm">
            {r.tabs.drivers}
          </TabsTrigger>
          <TabsTrigger value="advanced" className="col-span-2 h-8 min-w-0 px-2 text-center text-xs sm:col-span-1 sm:px-3 sm:text-sm">
            {r.tabs.advanced}
          </TabsTrigger>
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
