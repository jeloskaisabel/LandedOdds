import type { SimOutputs } from "../engine";
import type { ReportJson } from "../ai/guard";
import { AiReportCard } from "@/components/blocks/simulator/AiReportCard";
import { Journey } from "@/components/blocks/simulator/Journey";import { NaiveVsReal } from "@/components/blocks/simulator/NaiveVsReal";
import { VerdictCard } from "@/components/blocks/simulator/VerdictCard";
import { WhatIfCard, type WhatIf } from "@/components/blocks/simulator/WhatIf";
import type { FobSource } from "./form";
import { fill, type Lang, type Strings } from "./i18n";
import { changeLine, winsOfTen, type ChangeInfo } from "./live";
import type { Manifest } from "./manifest";
import type { Plan } from "./plan";
import { BenefitNotice } from "./BenefitNotice";
import { CostList } from "./CostList";

/**
 * Right column bento: journey (once a product is chosen), verdict, the
 * one-line "what changed", benefit scenarios, naive-vs-real, sourced cost list
 * and what-if controls. The detail tabs live in the full-width section below.
 */
export function Results({
  out,
  altOut,
  manifest,
  plan,
  report,
  strings,
  lang,
  targetPct,
  whatIf,
  onWhatIfChange,
  portLabel,
  journeyKey,
  showJourney,
  change,
  fobSource,
  fxLabel,
}: {
  out: SimOutputs;
  report: ReportJson;
  altOut: SimOutputs | null;
  manifest: Manifest;
  plan: Plan;
  strings: Strings;
  lang: Lang;
  targetPct: number;
  whatIf: WhatIf;
  onWhatIfChange: (w: WhatIf) => void;
  portLabel: string;
  journeyKey: string;
  showJourney: boolean;
  change: ChangeInfo | null;
  fobSource: FobSource;
  fxLabel: string;
}) {
  const r = strings.results;
  const renewalLine =
    plan.benefit && !plan.benefitActive && altOut
      ? fill(r.benefitRenewedLine, { n: winsOfTen(altOut) })
      : null;

  return (
    <div className="flex flex-col gap-4">
      {showJourney ? (
        <Journey
          key={journeyKey}
          manifest={manifest}
          portLabel={portLabel}
          mode={plan.mode}
          strings={strings}
          lang={lang}
        />
      ) : null}

      <VerdictCard
        out={out}
        strings={strings}
        lang={lang}
        targetPct={targetPct}
        alternative={renewalLine}
      />

      <AiReportCard strings={strings} report={report} lang={lang} />

      {change ? (
        <p
          role="status"
          className="rounded-[var(--radius-md)] border border-border bg-card px-3 py-2 text-sm text-foreground"
        >
          {changeLine(change, strings)}
        </p>
      ) : null}

      <BenefitNotice
        plan={plan}
        out={out}
        altOut={altOut}
        strings={strings}
        lang={lang}
        variant="card"
      />

      <NaiveVsReal
        naivePct={out.naiveMarginPct}
        realP50={out.realMargin.p50}
        strings={strings}
        lang={lang}
      />

      <CostList
        manifest={manifest}
        plan={plan}
        strings={strings}
        lang={lang}
        fobSource={fobSource}
        fxLabel={fxLabel}
      />

      <WhatIfCard value={whatIf} onChange={onWhatIfChange} strings={strings} lang={lang} />

      <p className="text-xs text-muted-foreground">
        {fill(r.source, { n: out.n.toLocaleString(lang === "es" ? "es-BO" : "en-US") })}
      </p>
    </div>
  );
}
