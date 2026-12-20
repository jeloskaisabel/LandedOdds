import { CATEGORIES, fxData, type Category } from "../data";
import { fill, type Lang, type Strings } from "./i18n";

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

function categoryFreight(cat: Category): Pick<FormState, "freightMin" | "freightMode" | "freightMax" | "internalTransportUsd"> {
  const [min, mode, max] = cat.freightUsdRange;
  return { freightMin: min, freightMode: mode, freightMax: max, internalTransportUsd: cat.internalTransportUsd };
}

function NumberField({
  label,
  value,
  onChange,
  hint,
  suffix,
  id,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  suffix?: string;
  id: string;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="input-wrap">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        />
        {suffix ? <span className="suffix">{suffix}</span> : null}
      </span>
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

function TriField({
  label,
  values,
  onChange,
  labels,
  suffix,
  id,
}: {
  label: string;
  values: [number, number, number];
  onChange: (v: [number, number, number]) => void;
  labels: [string, string, string];
  suffix?: string;
  id: string;
}) {
  return (
    <fieldset className="tri">
      <legend>{label}</legend>
      <div className="tri-row">
        {([0, 1, 2] as const).map((i) => (
          <span key={i} className="input-wrap">
            <input
              id={`${id}-${i}`}
              aria-label={`${label} (${labels[i]})`}
              type="number"
              inputMode="decimal"
              value={Number.isFinite(values[i]) ? values[i] : ""}
              onChange={(e) => {
                const next = [...values] as [number, number, number];
                next[i] = e.target.value === "" ? 0 : Number(e.target.value);
                onChange(next);
              }}
            />
            <span className="suffix">{`${labels[i]}${suffix ? " " + suffix : ""}`}</span>
          </span>
        ))}
      </div>
    </fieldset>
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
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2>{t.heading}</h2>

      <div className="field">
        <label htmlFor="productText">{t.productText}</label>
        <textarea
          id="productText"
          rows={2}
          placeholder={t.productTextHint}
          value={form.productText}
          onChange={(e) => patch({ productText: e.target.value })}
        />
      </div>

      <div className="two-col">
        <div className="field">
          <label htmlFor="category">{t.category}</label>
          <select
            id="category"
            value={form.categoryId}
            onChange={(e) => {
              const next = CATEGORIES.find((c) => c.id === e.target.value) ?? CATEGORIES[0];
              patch({
                categoryId: next.id,
                ...categoryFreight(next),
                gaRatePct: Math.round(((next.gaRange[0] + next.gaRange[1]) / 2) * 100),
              });
            }}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === "es" ? c.es : c.en}
              </option>
            ))}
          </select>
        </div>
        <NumberField
          id="gaRate"
          label={t.dutyRate}
          suffix="%"
          value={form.gaRatePct}
          onChange={(v) => patch({ gaRatePct: v })}
          hint={fill(t.dutyHint, {
            min: Math.round(cat.gaRange[0] * 100),
            max: Math.round(cat.gaRange[1] * 100),
          })}
        />
      </div>

      <div className="two-col">
        <NumberField id="units" label={t.units} value={form.units} onChange={(v) => patch({ units: v })} />
        <NumberField
          id="unitsPerMonth"
          label={t.unitsPerMonth}
          value={form.unitsPerMonth}
          onChange={(v) => patch({ unitsPerMonth: v })}
        />
      </div>

      <TriField
        id="fob"
        label={t.fob}
        values={[form.fobMin, form.fobMode, form.fobMax]}
        onChange={(v) => patch({ fobMin: v[0], fobMode: v[1], fobMax: v[2] })}
        labels={[t.min, t.mode, t.max]}
        suffix="USD"
      />

      <TriField
        id="freight"
        label={t.freight}
        values={[form.freightMin, form.freightMode, form.freightMax]}
        onChange={(v) => patch({ freightMin: v[0], freightMode: v[1], freightMax: v[2] })}
        labels={[t.min, t.mode, t.max]}
        suffix="USD"
      />

      <div className="two-col">
        <NumberField
          id="internalTransport"
          label={`${t.internalTransport} (${t.assumption})`}
          suffix="USD"
          value={form.internalTransportUsd}
          onChange={(v) => patch({ internalTransportUsd: v })}
          hint={t.inlandHint}
        />
        <NumberField
          id="contraband"
          label={t.contraband}
          suffix="%"
          value={form.contrabandPct}
          onChange={(v) => patch({ contrabandPct: v })}
          hint={fill(t.contrabandHint, { risk: strings.risk[cat.contrabandRisk] })}
        />
      </div>

      <TriField
        id="sale"
        label={t.salePrice}
        values={[form.saleMin, form.saleMode, form.saleMax]}
        onChange={(v) => patch({ saleMin: v[0], saleMode: v[1], saleMax: v[2] })}
        labels={[t.min, t.mode, t.max]}
        suffix="Bs"
      />

      <div className="two-col">
        <NumberField
          id="fxToday"
          label={t.fxToday}
          value={form.fxToday}
          onChange={(v) => patch({ fxToday: v })}
          hint={fill(strings.form.fxHint, {
            date: fxData.asOf,
            official: fxData.official.toLocaleString(lang === "es" ? "es-BO" : "en-US"),
          })}
        />
        <NumberField
          id="target"
          label={t.target}
          suffix="%"
          value={form.targetPct}
          onChange={(v) => patch({ targetPct: v })}
        />
      </div>

      <TriField
        id="fxPay"
        label={t.fxPay}
        values={[form.fxPayMin, form.fxPayMode, form.fxPayMax]}
        onChange={(v) => patch({ fxPayMin: v[0], fxPayMode: v[1], fxPayMax: v[2] })}
        labels={[t.min, t.mode, t.max]}
        suffix="Bs/USD"
      />

      {errors.length > 0 && (
        <div className="errors" role="alert">
          <strong>{t.errors}</strong>
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <button type="submit" className="primary">
        {t.simulate}
      </button>
    </form>
  );
}
