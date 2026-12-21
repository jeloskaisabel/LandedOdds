import { Button } from "@/components/ui/button";
import { SHIPPING } from "../data";
import { fill, type Lang, type Strings } from "./i18n";
import { num } from "./format";
import type { FormState } from "./form";
import type { Plan } from "./plan";
import { BenefitNotice } from "./BenefitNotice";
import type { SimOutputs } from "../engine";

/**
 * Inline warnings right under the sentence: benefit expiry next to the route,
 * shipping/courier rule, and capital/MOQ next to the units/capital chips.
 */
export function SentenceWarnings({
  form,
  plan,
  out,
  altOut,
  strings,
  lang,
  fxLabel,
  maxUnits,
  onUseUnits,
}: {
  form: FormState;
  plan: Plan;
  out: SimOutputs | null;
  altOut: SimOutputs | null;
  strings: Strings;
  lang: Lang;
  fxLabel: string;
  maxUnits: number;
  onUseUnits: (units: number) => void;
}) {
  const t = strings;
  const q1 = t.form.q1;
  const modeSpec = SHIPPING.modes[plan.mode];
  const modeLabel = lang === "es" ? modeSpec.es : modeSpec.en;
  const duty = plan.benefit && plan.benefitActive ? plan.benefit.decree : t.sources.ds5646;

  return (
    <div className="flex flex-col gap-2.5">
      <p className="font-mono text-[0.6875rem] leading-relaxed text-muted-foreground">
        {fill(form.saleFromText ? t.sentence.sourcesSale : t.sentence.sources, {
          fob: t.sources[form.fobSource],
          duty,
          fx: fxLabel,
        })}
      </p>

      {out ? (
        <BenefitNotice
          plan={plan}
          out={out}
          altOut={altOut}
          strings={strings}
          lang={lang}
          variant="inline"
        />
      ) : null}

      <div className="flex flex-col gap-1.5 rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-xs leading-relaxed text-foreground">
        <p>{fill(t.sentence.shippingLine, { mode: modeLabel })}</p>
        {plan.mode === "courier" ? (
          <p className="text-muted-foreground">
            {plan.courierOk ? t.results.courierNote : t.results.courierOverWeight}{" "}
            <span>{t.results.courierCap}</span>
          </p>
        ) : null}
      </div>

      <div
        className="flex flex-col gap-1.5 rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-xs leading-relaxed text-foreground"
        aria-live="polite"
      >
        {form.capitalUsd > 0 && maxUnits > 0 ? (
          <>
            <p>
              {fill(q1.capitalReach, {
                capital: num(form.capitalUsd, lang, 0),
                n: maxUnits,
              })}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 w-fit text-xs"
              onClick={() => onUseUnits(maxUnits)}
            >
              {fill(q1.capitalUse, { n: maxUnits })}
            </Button>
          </>
        ) : form.capitalUsd > 0 ? (
          <p>
            {fill(q1.capitalNone, { capital: num(form.capitalUsd, lang, 0) })}
          </p>
        ) : null}
        {form.moq > 0 && form.moq > maxUnits ? (
          <p className="font-medium text-warning-text">
            {fill(q1.moqWarn, { moq: form.moq, n: maxUnits })}
          </p>
        ) : form.moq > 0 && form.units < form.moq ? (
          <p className="font-medium text-warning-text">
            {fill(q1.moqBelow, { moq: form.moq })}
          </p>
        ) : null}
      </div>
    </div>
  );
}
