import { CATEGORIES, fxData, type Category } from "../data";
import { fill, type Lang, type Strings } from "./i18n";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export interface FormState {
  productText: string;
  categoryId: string;
  units: number;
  fobMin: number;
  fobMode: number;
  fobMax: number;
  freightMin: number;
  freightMode: number;
  freightMax: number;
  internalTransportUsd: number;
  gaRatePct: number;
  saleMin: number;
  saleMode: number;
  saleMax: number;
  unitsPerMonth: number;
  fxToday: number;
  fxPayMin: number;
  fxPayMode: number;
  fxPayMax: number;
  contrabandPct: number;
  targetPct: number;
}

/** Demo defaults match sample product #1 (bluetooth earbuds). */
export function initialForm(): FormState {
  const cat = CATEGORIES[0];
  return {
    productText: "",
    categoryId: cat.id,
    units: 200,
    fobMin: 2.8,
    fobMode: 3.2,
    fobMax: 4,
    ...categoryFreight(cat),
    gaRatePct: Math.round(((cat.gaRange[0] + cat.gaRange[1]) / 2) * 100),
    saleMin: 60,
    saleMode: 80,
    saleMax: 100,
    unitsPerMonth: 40,
    fxToday: fxData.official,
    fxPayMin: fxData.suggestedScenario.min,
    fxPayMode: fxData.suggestedScenario.mode,
    fxPayMax: fxData.suggestedScenario.max,
    contrabandPct: 0,
    targetPct: 30,
  };
}

/** The example the hero button loads: bluetooth earbuds from Alibaba. */
export const EXAMPLE_PRODUCT_TEXT =
  "Audífonos bluetooth, 200 unidades, $us 3,20 c/u en Alibaba";

function categoryFreight(
  cat: Category,
): Pick<FormState, "freightMin" | "freightMode" | "freightMax" | "internalTransportUsd"> {
  const [min, mode, max] = cat.freightUsdRange;
  return { freightMin: min, freightMode: mode, freightMax: max, internalTransportUsd: cat.internalTransportUsd };
}

function Field({
  label,
  hint,
  id,
  children,
}: {
  label: string;
  hint?: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      {children}
      {hint ? <p className="text-xs leading-snug text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  hint,
  id,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  id: string;
  step?: number;
}) {
  return (
    <Field label={label} hint={hint} id={id}>
      <NumberInput
        id={id}
        value={value}
        onValueChange={onChange}
        step={step}
        className="tabular-nums"
      />
    </Field>
  );
}

/** A triangular range: mín / probable / máx side by side. */
function TriField({
  label,
  values,
  onChange,
  labels,
  id,
  step = 1,
}: {
  label: string;
  values: [number, number, number];
  onChange: (v: [number, number, number]) => void;
  labels: [string, string, string];
  id: string;
  step?: number;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-sm font-medium text-foreground">{label}</legend>
      <div className="grid grid-cols-3 gap-2">
        {([0, 1, 2] as const).map((i) => (
          <div key={i} className="flex flex-col gap-1">
            <NumberInput
              id={`${id}-${i}`}
              aria-label={`${label} (${labels[i]})`}
              value={values[i]}
              step={step}
              onValueChange={(v) => {
                const next = [...values] as [number, number, number];
                next[i] = v;
                onChange(next);
              }}
              className="tabular-nums"
            />
            <span className="font-mono text-xs text-muted-foreground">{labels[i]}</span>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function SectionHeading({ no, title }: { no: string; title: string }) {
  return (
    <h3 className="flex items-baseline gap-2 border-b border-border pb-2">
      <span className="font-mono text-xs text-primary-text">{no}</span>
      <span className="text-base font-semibold text-foreground">{title}</span>
    </h3>
  );
}

export function SimulatorForm({
  form,
  setForm,
  strings,
  lang,
  errors,
  onSubmit,
}: {
  form: FormState;
  setForm: (f: FormState) => void;
  strings: Strings;
  lang: Lang;
  errors: string[];
  onSubmit: () => void;
}) {
  const t = strings.form;
  const cat = CATEGORIES.find((c) => c.id === form.categoryId) ?? CATEGORIES[0];
  const patch = (p: Partial<FormState>) => setForm({ ...form, ...p });

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 id="form-heading" className="text-lg font-semibold text-foreground">
        {t.heading}
      </h2>

      <section className="flex flex-col gap-4" aria-labelledby="form-product">
        <SectionHeading no="01" title={t.sectionProduct} />
        <Field label={t.productText} id="productText">
          <Textarea
            id="productText"
            rows={2}
            placeholder={t.productTextHint}
            value={form.productText}
            onChange={(e) => patch({ productText: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t.category} id="category">
            <Select
              value={form.categoryId}
              onValueChange={(v) => {
                const next = CATEGORIES.find((c) => c.id === v) ?? CATEGORIES[0];
                patch({
                  categoryId: next.id,
                  ...categoryFreight(next),
                  gaRatePct: Math.round(((next.gaRange[0] + next.gaRange[1]) / 2) * 100),
                });
              }}
            >
              <SelectTrigger id="category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {lang === "es" ? c.es : c.en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <NumberField id="units" label={t.units} value={form.units} onChange={(v) => patch({ units: v })} />
          <NumberField
            id="unitsPerMonth"
            label={t.unitsPerMonth}
            value={form.unitsPerMonth}
            onChange={(v) => patch({ unitsPerMonth: v })}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="form-numbers">
        <SectionHeading no="02" title={t.sectionNumbers} />
        <TriField
          id="fob"
          label={t.fob}
          values={[form.fobMin, form.fobMode, form.fobMax]}
          onChange={(v) => patch({ fobMin: v[0], fobMode: v[1], fobMax: v[2] })}
          labels={[t.min, t.mode, t.max]}
          step={0.1}
        />
        <TriField
          id="freight"
          label={t.freight}
          values={[form.freightMin, form.freightMode, form.freightMax]}
          onChange={(v) => patch({ freightMin: v[0], freightMode: v[1], freightMax: v[2] })}
          labels={[t.min, t.mode, t.max]}
          step={10}
        />
        <TriField
          id="sale"
          label={t.salePrice}
          values={[form.saleMin, form.saleMode, form.saleMax]}
          onChange={(v) => patch({ saleMin: v[0], saleMode: v[1], saleMax: v[2] })}
          labels={[t.min, t.mode, t.max]}
          step={5}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <NumberField
            id="internalTransport"
            label={`${t.internalTransport} (${t.assumption})`}
            value={form.internalTransportUsd}
            onChange={(v) => patch({ internalTransportUsd: v })}
            hint={t.inlandHint}
            step={10}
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
          id="fxPay"
          label={t.fxPay}
          values={[form.fxPayMin, form.fxPayMode, form.fxPayMax]}
          onChange={(v) => patch({ fxPayMin: v[0], fxPayMode: v[1], fxPayMax: v[2] })}
          labels={[t.min, t.mode, t.max]}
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
        </div>
      </section>

      {errors.length > 0 && (
        <div className="rounded-[var(--radius-md)] border border-destructive/40 bg-destructive/5 p-3" role="alert">
          <strong className="text-sm font-semibold text-destructive-text">{t.errors}</strong>
          <ul className="mt-1 list-inside list-disc text-sm text-destructive-text">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full">
        {t.simulate}
      </Button>
    </form>
  );
}
