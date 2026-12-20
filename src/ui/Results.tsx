import type { SimOutputs } from "../engine";
import type { Manifest } from "./manifest";
import type { Lang, Strings } from "./i18n";
import { fill } from "./i18n";
import { dateLong, pct } from "./format";
import { SHIPPING } from "../data";
import type { Plan } from "./plan";
import { buildReportJson } from "../ai/report";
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
  altOut,
  manifest,
  plan,
  strings,
  lang,
  targetPct,
  whatIf,
  onWhatIfChange,
  portLabel,
  runId,
  productName,
  categoryLabel,
  units,
  salePriceBs,
  fobUnitUsd,
  fxPay,
}: {
  out: SimOutputs;
  /** "If the 0% benefit ends" scenario, only when it expires before arrival. */
  altOut: SimOutputs | null;
  plan: Plan;
  manifest: Manifest;
  strings: Strings;
  lang: Lang;
  targetPct: number;
  whatIf: WhatIf;
  onWhatIfChange: (w: WhatIf) => void;
  portLabel: string;
  /** Changes once per simulation so the journey plays again. */
  runId: number;
  productName: string;
  categoryLabel: string;
  units: number;
  salePriceBs: number;
  fobUnitUsd: number;
  fxPay: number;
}) {
  const r = strings.results;
  const report = buildReportJson({
    out,
    altOut,
    plan,
    manifest,
    targetPct,
    productName,
    categoryLabel,
    driverLabels: strings.drivers as Record<string, string>,
    lang,
    units,
    salePriceBs,
    fobUnitUsd,
    fxPay,
  });

  return (
    <div className="flex flex-col gap-6">
      <Journey key={runId} manifest={manifest} portLabel={portLabel} strings={strings} lang={lang} />

      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          {fill(r.shippingNow, {
            mode: lang === "es" ? SHIPPING.modes[plan.mode].es : SHIPPING.modes[plan.mode].en,
          })}
        </p>
        {plan.mode === "courier" ? (
          <p className="rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-sm text-foreground">
            {plan.courierOk ? r.courierNote : r.courierOverWeight}{" "}
            <span className="text-muted-foreground">{r.courierCap}</span>
          </p>
        ) : null}

        {plan.benefit && plan.benefitActive ? (
          <p className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-sm text-foreground">
            <span className="rounded-[var(--radius-sm)] border border-foreground/70 px-1.5 py-0.5 font-mono text-[0.6875rem] font-bold uppercase tracking-wide">
              {fill(r.benefitActiveChip, { decree: plan.benefit.decree })}
            </span>
            {fill(r.benefitActiveLine, {
              arrival: dateLong(plan.arrivalIso, lang),
              decree: plan.benefit.decree,
              validUntil: dateLong(plan.benefit.validUntil, lang),
            })}
          </p>
        ) : null}

        {plan.benefit && !plan.benefitActive && altOut ? (
          <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-warning-text/60 bg-warning-text/5 p-4">
            <p className="text-base font-semibold text-foreground">
              {fill(r.benefitExpiredLine, {
                arrival: dateLong(plan.arrivalIso, lang),
                validUntil: dateLong(plan.benefit.validUntil, lang),
              })}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: r.benefitRenewed, o: out },
                {
                  label: fill(r.benefitExpired, { rate: Math.round(plan.nominalGaRate * 100) }),
                  o: altOut,
                },
              ].map(({ label, o }) => {
                const wins = Math.round((1 - o.probLoss) * 10);
                const losses = Math.round(o.probLoss * 10);
                return (
                  <div key={label} className="rounded-[var(--radius-md)] bg-card p-3">
                    <p className="text-xs font-medium text-muted-foreground">{label}</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {fill(r.winSentence, { n: wins })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {fill(r.loseSentence, { n: losses })}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {fill(r.typicalMargin, { pct: pct(o.realMargin.p50, lang) })}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {lang === "es"
                ? `${plan.benefit.decree}: ${plan.benefit.covers}`
                : `${plan.benefit.decree}: ${plan.benefit.covers}`}
            </p>
          </div>
        ) : null}
      </div>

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
          <AiReportCard strings={strings} report={report} />
        </TabsContent>
        <TabsContent value="advanced" className="mt-0">
          <AdvancedDetail out={out} strings={strings} lang={lang} />
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground">
        {fill(r.source, { n: out.n.toLocaleString(lang === "es" ? "es-BO" : "en-US") })}
      </p>
    </div>
  );
}
