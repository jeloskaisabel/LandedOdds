import { Button } from "@/components/ui/button";
import { SHIPPING, categoryById, CATEGORIES, fxData, type ShippingMode } from "../data";
import { Field, NumberField, TriField } from "./AssumptionFields";
import { CategoryPicker } from "./CategoryPicker";
import { normalize, type FormState } from "./form";
import { fill, type Lang, type Strings } from "./i18n";
import type { Plan } from "./plan";

type Change = (next: FormState, meta: null, phase?: "scrub" | "commit") => void;

/** Everything else the engine needs, collapsed under "Ajustar supuestos". */
export function AssumptionsPanel({
  form,
  onFormChange,
  strings,
  lang,
  plan,
}: {
  form: FormState;
  onFormChange: Change;
  strings: Strings;
  lang: Lang;
  plan: Plan;
}) {
  const t = strings.form;
  const cat = categoryById(form.categoryId) ?? CATEGORIES[0];
  const labels: [string, string, string] = [t.min, t.mode, t.max];
  const patch = (p: Partial<FormState>) => onFormChange(normalize({ ...form, ...p }), null);

  return (
    <details className="rounded-[var(--radius-lg)] border border-border bg-card/70 px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-foreground">
        {t.assumptions}
      </summary>
      <p className="mt-1 text-xs leading-snug text-muted-foreground">{t.assumptionsHint}</p>
      <div className="mt-4 flex flex-col gap-4">
        <CategoryPicker
          form={form}
          onFormChange={(next) => onFormChange(normalize(next), null)}
          strings={strings}
          lang={lang}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-foreground">{t.q1.conditionLabel}</legend>
          <div className="flex gap-2">
            {(["new", "used"] as const).map((c) => (
              <Button
                key={c}
                type="button"
                variant={form.condition === c ? "default" : "outline"}
                size="sm"
                aria-pressed={form.condition === c}
                onClick={() => patch({ condition: c })}
              >
                {c === "new" ? t.q1.conditionNew : t.q1.conditionUsed}
              </Button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <NumberField
            id="unitsPerMonth"
            label={t.unitsPerMonth}
            value={form.unitsPerMonth}
            onChange={(v) => patch({ unitsPerMonth: v })}
            hint={t.q5.hint}
            step={5}
          />
          <Field label={t.q1.shippingLabel} hint={t.q1.shippingHint} id="shippingMode">
            <select
              id="shippingMode"
              value={form.shippingMode}
              onChange={(e) =>
                patch({ shippingMode: e.target.value as ShippingMode | "auto" })
              }
              className="h-9 rounded-[var(--radius-md)] border border-border bg-card px-2 text-sm text-foreground"
            >
              <option value="auto">{t.q1.shippingAuto}</option>
              {(["courier", "consolidated", "container"] as const).map((m) => (
                <option key={m} value={m}>
                  {lang === "es" ? SHIPPING.modes[m].es : SHIPPING.modes[m].en}
                </option>
              ))}
            </select>
          </Field>
          <NumberField
            id="gaRate"
            label={t.dutyRate}
            value={form.gaRatePct}
            onChange={(v) => patch({ gaRatePct: v })}
            hint={fill(t.dutyHint, {
              min: Math.round(cat.gaRange[0] * 100),
              max: Math.round(cat.gaRange[1] * 100),
            })}
          />
          <NumberField
            id="contraband"
            label={t.contraband}
            value={form.contrabandPct}
            onChange={(v) => patch({ contrabandPct: v })}
            hint={fill(t.contrabandHint, { risk: strings.risk[cat.contrabandRisk] })}
          />
        </div>
        <TriField
          id="fob"
          label={t.fob}
          values={[form.fobMin, form.fobMode, form.fobMax]}
          onChange={(v) => patch({ fobMin: v[0], fobMode: v[1], fobMax: v[2], fobSource: "assumption" })}
          labels={labels}
          step={0.1}
        />
        <p className="-mt-2 text-xs leading-snug text-muted-foreground">{t.fobHint}</p>
        <TriField
          id="sale"
          label={t.salePrice}
          values={[form.saleMin, form.saleMode, form.saleMax]}
          onChange={(v) => patch({ saleMin: v[0], saleMode: v[1], saleMax: v[2] })}
          labels={labels}
          step={5}
        />
        <TriField
          id="freight"
          label={t.freight}
          values={[form.freightMin, form.freightMode, form.freightMax]}
          onChange={(v) => patch({ freightMin: v[0], freightMode: v[1], freightMax: v[2] })}
          labels={labels}
          step={10}
        />
        <div>
          <TriField
            id="transport"
            label={`${t.internalTransport} (${t.assumption})`}
            values={[form.transportMin, form.internalTransportUsd, form.transportMax]}
            onChange={(v) =>
              patch({ transportMin: v[0], internalTransportUsd: v[1], transportMax: v[2] })
            }
            labels={labels}
            step={10}
          />
          <p className="mt-1 text-xs leading-snug text-muted-foreground">{t.inlandHint}</p>
        </div>
        <TriField
          id="fxPay"
          label={t.fxPay}
          values={[form.fxPayMin, form.fxPayMode, form.fxPayMax]}
          onChange={(v) => patch({ fxPayMin: v[0], fxPayMode: v[1], fxPayMax: v[2] })}
          labels={labels}
          step={0.1}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <NumberField
            id="fxToday"
            label={t.fxToday}
            value={form.fxToday}
            onChange={(v) => patch({ fxToday: v })}
            hint={fill(t.fxHint, {
              date: fxData.asOf,
              official: fxData.official.toLocaleString(lang === "es" ? "es-BO" : "en-US"),
            })}
            step={0.01}
          />
          <NumberField
            id="target"
            label={t.target}
            value={form.targetPct}
            onChange={(v) => patch({ targetPct: v })}
          />
          <NumberField
            id="weightKg"
            label={t.q1.weight}
            value={form.weightKg}
            onChange={(v) => patch({ weightKg: v })}
            hint={t.q1.weightHint}
            step={1}
          />
        </div>
        <p className="text-xs leading-snug text-muted-foreground">
          {fill(t.feesNote, {
            min: Math.round(plan.feesPctOfFobRange[0] * 100),
            max: Math.round(plan.feesPctOfFobRange[1] * 100),
            mode: Math.round(plan.feesPctOfFobMode * 100),
          })}
        </p>
        <p className="rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          {t.uncertainty}
        </p>
      </div>
    </details>
  );
}
