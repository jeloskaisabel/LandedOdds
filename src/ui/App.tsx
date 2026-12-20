import { useEffect, useState } from "react";
import { simulate, validateInputs, type SimInputs, type SimOutputs } from "../engine";
import { localizeError, strings, type Lang } from "./i18n";
import { initialForm, SimulatorForm, type FormState } from "./SimulatorForm";
import { Results } from "./Results";

function toSimInputs(f: FormState): SimInputs {
  return {
    fobUnitUsd: { min: f.fobMin, mode: f.fobMode, max: f.fobMax },
    qty: f.units,
    freightUsd: { min: f.freightMin, mode: f.freightMode, max: f.freightMax },
    internalTransportUsd: f.internalTransportUsd,
    gaRate: f.gaRatePct / 100,
    fxToday: f.fxToday,
    fxPay: { min: f.fxPayMin, mode: f.fxPayMode, max: f.fxPayMax },
    salePriceBs: { min: f.saleMin, mode: f.saleMode, max: f.saleMax },
    unitsPerMonth: f.unitsPerMonth,
    contrabandPressure: f.contrabandPct / 100,
    targetMarginPct: f.targetPct / 100,
  };
}

export function App() {
  const [lang, setLang] = useState<Lang>("es");
  const [form, setFormState] = useState(initialForm);
  const [errors, setErrors] = useState<string[]>([]);
  const [out, setOut] = useState<SimOutputs | null>(null);
  const [stale, setStale] = useState(false);
  const t = strings[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setForm = (f: FormState) => {
    setFormState(f);
    if (out) setStale(true);
  };

  const onSubmit = () => {
    const inputs = toSimInputs(form);
    const codes = validateInputs(inputs);
    if (form.units < 1) codes.unshift("ui:unitsAtLeast1");
    const localized = codes.map((c) =>
      c === "ui:unitsAtLeast1" ? t.validation.unitsAtLeast1 : localizeError(c, t),
    );
    setErrors(localized);
    setStale(false);
    setOut(codes.length === 0 ? simulate(inputs) : null);
  };

  return (
    <div className="app">
      <header>
        <div>
          <h1>{t.appTitle}</h1>
          <p className="tagline">{t.tagline}</p>
        </div>
        <button className="lang" onClick={() => setLang(lang === "es" ? "en" : "es")}>
          {t.langToggle}
        </button>
      </header>

      <main>
        <SimulatorForm
          form={form}
          setForm={setForm}
          strings={t}
          lang={lang}
          errors={errors}
          onSubmit={onSubmit}
        />
        {out && stale ? <p className="stale">{t.stale}</p> : null}
        {out ? (
          <div aria-live="polite" className={stale ? "outdated" : undefined}>
            <Results out={out} strings={t} lang={lang} targetPct={form.targetPct} />
          </div>
        ) : null}
      </main>

      <footer>
        <p className="fineprint">
          {lang === "es"
            ? "IVA de importación 14,94% sobre CIF+GA. Semilla fija para un demo reproducible."
            : "Import VAT 14.94% on CIF+GA. Fixed seed for a reproducible demo."}
        </p>
      </footer>
    </div>
  );
}
