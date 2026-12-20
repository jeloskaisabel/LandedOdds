import type { SimOutputs } from "../engine";
import { dateLong, pct } from "./format";
import { fill, type Lang, type Strings } from "./i18n";
import type { Plan } from "./plan";

function Scenarios({
  out,
  altOut,
  plan,
  strings,
  lang,
}: {
  out: SimOutputs;
  altOut: SimOutputs;
  plan: Plan;
  strings: Strings;
  lang: Lang;
}) {
  const r = strings.results;
  const rows = [
    {
      label: fill(r.benefitExpired, { rate: Math.round(plan.nominalGaRate * 100) }),
      o: out,
      main: true,
    },
    { label: r.benefitRenewed, o: altOut, main: false },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {rows.map(({ label, o, main }) => {
        const wins = Math.round((1 - o.probLoss) * 10);
        const losses = Math.round(o.probLoss * 10);
        return (
          <div
            key={label}
            className={`rounded-[var(--radius-md)] bg-card p-3 ${
              main ? "ring-1 ring-foreground/20" : ""
            }`}
          >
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
  );
}

/**
 * 2026 zero-tariff benefit notice. Inline variant sits next to the route/order
 * sentence; card variant shows both "renewed" and "expired" scenarios.
 */
export function BenefitNotice({
  plan,
  out,
  altOut,
  strings,
  lang,
  variant,
}: {
  plan: Plan;
  out: SimOutputs;
  altOut: SimOutputs | null;
  strings: Strings;
  lang: Lang;
  variant: "inline" | "card";
}) {
  if (!plan.benefit) return null;
  const r = strings.results;
  const benefit = plan.benefit;

  if (variant === "inline") {
    if (plan.benefitActive) {
      return (
        <p className="flex flex-wrap items-center gap-2 text-xs text-foreground">
          <span className="rounded-[var(--radius-sm)] border border-foreground/70 px-1.5 py-0.5 font-mono text-[0.625rem] font-bold uppercase tracking-wide">
            {fill(r.benefitActiveChip, { decree: benefit.decree })}
          </span>
          {fill(r.benefitActiveLine, {
            arrival: dateLong(plan.arrivalIso, lang),
            decree: benefit.decree,
            validUntil: dateLong(benefit.validUntil, lang),
          })}
        </p>
      );
    }
    return (
      <p className="rounded-[var(--radius-md)] border border-warning-text/50 bg-warning-text/5 px-2.5 py-2 text-xs font-medium leading-relaxed text-foreground">
        {fill(r.benefitExpiredLine, {
          arrival: dateLong(plan.arrivalIso, lang),
          validUntil: dateLong(benefit.validUntil, lang),
        })}
      </p>
    );
  }

  if (plan.benefitActive) {
    return (
      <p className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-sm text-foreground">
        <span className="rounded-[var(--radius-sm)] border border-foreground/70 px-1.5 py-0.5 font-mono text-[0.6875rem] font-bold uppercase tracking-wide">
          {fill(r.benefitActiveChip, { decree: benefit.decree })}
        </span>
        {fill(r.benefitActiveLine, {
          arrival: dateLong(plan.arrivalIso, lang),
          decree: benefit.decree,
          validUntil: dateLong(benefit.validUntil, lang),
        })}
      </p>
    );
  }

  if (!altOut) return null;
  const covers =
    lang === "es" ? (benefit.coversEs ?? benefit.covers) : (benefit.coversEn ?? benefit.covers);
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-warning-text/60 bg-warning-text/5 p-4">
      <p className="text-base font-semibold text-foreground">
        {fill(r.benefitExpiredLine, {
          arrival: dateLong(plan.arrivalIso, lang),
          validUntil: dateLong(benefit.validUntil, lang),
        })}
      </p>
      <Scenarios out={out} altOut={altOut} plan={plan} strings={strings} lang={lang} />
      <p className="text-xs text-muted-foreground">
        {benefit.decree}: {covers}
      </p>
    </div>
  );
}
