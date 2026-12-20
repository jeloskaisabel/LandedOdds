import { useEffect, useMemo, useRef, useState } from "react";
import { Pencil } from "lucide-react";

import { Steps } from "@/components/ui/steps";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  simulate,
  validateInputs,
  type Range,
  type SimInputs,
  type SimOutputs,
} from "../engine";
import { localizeError, strings, type Lang } from "./i18n";
import { buildManifest, type Manifest } from "./manifest";
import {
  EXAMPLE_CHIPS,
  initialForm,
  normalize,
  SimulatorForm,
  type FormState,
} from "./SimulatorForm";
import { Results } from "./Results";
import { FxChip } from "./FxChip";
import { planFor, TODAY_ISO, type Plan } from "./plan";
import { isBlocked, legalCheck } from "../data/legal";
import { routeById } from "../data/routes";
import { categoryById } from "../data";
import { NO_WHAT_IF, type WhatIf } from "@/components/blocks/simulator/WhatIf";

function toSimInputs(f: FormState, plan: Plan): SimInputs {
  return {
    fobUnitUsd: { min: f.fobMin, mode: f.fobMode, max: f.fobMax },
    qty: f.units,
    freightUsd: { min: f.freightMin, mode: f.freightMode, max: f.freightMax },
    internalTransportUsd: {
      min: f.transportMin,
      mode: f.internalTransportUsd,
      max: f.transportMax,
    },
    gaRate: plan.gaRate,
    feesPctOfFob: {
      min: plan.feesPctOfFobRange[0],
      mode: plan.feesPctOfFobMode,
      max: plan.feesPctOfFobRange[1],
    },
    fxToday: f.fxToday,
    fxPay: { min: f.fxPayMin, mode: f.fxPayMode, max: f.fxPayMax },
    salePriceBs: { min: f.saleMin, mode: f.saleMode, max: f.saleMax },
    unitsPerMonth: f.unitsPerMonth,
    contrabandPressure: f.contrabandPct / 100,
    targetMarginPct: f.targetPct / 100,
  };
}

function shiftRange(r: Range, delta: number): Range {
  const clamp = (v: number) => Math.max(0.01, v + delta);
  return typeof r === "number"
    ? clamp(r)
    : { min: clamp(r.min), mode: clamp(r.mode), max: clamp(r.max) };
}

function scaleRange(r: Range, factor: number): Range {
  return typeof r === "number"
    ? r * factor
    : { min: r.min * factor, mode: r.mode * factor, max: r.max * factor };
}

/** Re-run the engine on the last inputs with the what-if changes applied. */
export function applyWhatIf(inputs: SimInputs, w: WhatIf): SimInputs {
  if (w.fxDelta === 0 && w.discountPct === 0) return inputs;
  return {
    ...inputs,
    fxPay: shiftRange(inputs.fxPay, w.fxDelta),
    salePriceBs: scaleRange(inputs.salePriceBs, 1 - w.discountPct / 100),
  };
}

export function App() {
  const [lang, setLang] = useState<Lang>("es");
  const [form, setFormState] = useState(initialForm);
  const [screen, setScreen] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [out, setOut] = useState<SimOutputs | null>(null);
  const [lastInputs, setLastInputs] = useState<SimInputs | null>(null);
  const [whatIf, setWhatIf] = useState<WhatIf>(NO_WHAT_IF);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [altOut, setAltOut] = useState<SimOutputs | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [stale, setStale] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [simCount, setSimCount] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLElement>(null);
  const t = strings[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // After a successful simulation the form folds away and the full-width
  // verdict takes its place: bring it into view.
  useEffect(() => {
    if (simCount === 0) return;
    const id = requestAnimationFrame(() =>
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
    return () => cancelAnimationFrame(id);
  }, [simCount]);

  const setForm = (f: FormState) => {
    setFormState(normalize(f));
    if (out) setStale(true);
  };

  const run = (raw: FormState) => {
    const f = normalize(raw);
    const legal = legalCheck({
      condition: f.condition,
      productText: f.productText,
      categoryId: f.categoryId,
      lang,
    });
    if (isBlocked(legal)) {
      const blocked = legal.find((i) => i.level === "blocked")!;
      setErrors([`${t.results.legalBlockedTitle}: ${blocked.title}`]);
      setStale(false);
      setOut(null);
      setManifest(null);
      setAltOut(null);
      setPlan(null);
      return false;
    }
    const plan = planFor(f, TODAY_ISO);
    const inputs = toSimInputs(f, plan);
    const codes = validateInputs(inputs);
    if (f.units < 1) codes.unshift("ui:unitsAtLeast1");
    const localized = codes.map((c) =>
      c === "ui:unitsAtLeast1" ? t.validation.unitsAtLeast1 : localizeError(c, t),
    );
    setErrors(localized);
    setStale(false);
    if (codes.length === 0) {
      setOut(simulate(inputs));
      // Benefit expiring before arrival: also simulate "if it ends" at the category rate.
      setAltOut(
        plan.benefit && !plan.benefitActive
          ? simulate({ ...inputs, gaRate: plan.nominalGaRate })
          : null,
      );
      setLastInputs(inputs);
      setWhatIf(NO_WHAT_IF);
      setManifest(buildManifest(f, plan));
      setPlan(plan);
      setShowForm(false);
      setSimCount((c) => c + 1);
    } else {
      setOut(null);
      setManifest(null);
      setAltOut(null);
      setPlan(null);
    }
    return codes.length === 0;
  };

  const onSubmit = () => {
    run(form);
  };

  const tryExample = () => {
    const chip = EXAMPLE_CHIPS[0];
    const cat = initialForm();
    const f: FormState = {
      ...cat,
      productText: chip.text,
    };
    setFormState(normalize(f));
    setScreen(5);
    run(f);
  };

  const openForm = () => {
    setShowForm(true);
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const displayOut = useMemo(() => {
    if (!out || !lastInputs) return null;
    if (whatIf.fxDelta === 0 && whatIf.discountPct === 0) return out;
    return simulate(applyWhatIf(lastInputs, whatIf));
  }, [out, lastInputs, whatIf]);

  const currentStep = out && !stale ? 2 : screen === 0 ? 0 : 1;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-svh bg-background font-sans text-foreground">
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 lg:px-10">
            <div className="flex items-baseline gap-3">
              <span className="text-lg font-bold tracking-tight text-foreground">
                LandedOdds
              </span>
              <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
                {t.route}
              </span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <FxChip lang={lang} strings={t} />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLang(lang === "es" ? "en" : "es")}
              >
                {t.langToggle}
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-16 lg:px-10">
          <section className="max-w-2xl py-10 lg:py-14">
            <h1 className="text-3xl font-bold text-balance text-foreground lg:text-4xl">
              {t.tagline}
            </h1>
            <p className="mt-3 text-base text-muted-foreground">{t.hero.support}</p>
            <Button size="lg" className="mt-6" onClick={tryExample}>
              {t.hero.tryExample}
            </Button>
          </section>

          <Steps
            className="mb-6 lg:mb-8"
            currentStep={currentStep}
            steps={[
              { title: `1/3 · ${t.steps.product}` },
              { title: `2/3 · ${t.steps.numbers}` },
              { title: `3/3 · ${t.steps.verdict}` },
            ]}
          />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {showForm ? (
              <section
                ref={formRef}
                className="scroll-mt-4 lg:col-span-7"
                aria-labelledby="form-heading"
              >
                <SimulatorForm
                  form={form}
                  setForm={setForm}
                  strings={t}
                  lang={lang}
                  errors={errors}
                  onSubmit={onSubmit}
                  screen={screen}
                  setScreen={setScreen}
                />
              </section>
            ) : null}

            {!out || !manifest ? (
              <section className="lg:col-span-5" aria-labelledby="results-heading">
                <h2 id="results-heading" className="sr-only">
                  {t.results.heading}
                </h2>
                <Card className="border-dashed">
                  <CardContent className="py-10 text-center">
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                      {t.results.empty}
                    </p>
                  </CardContent>
                </Card>
              </section>
            ) : null}
          </div>

          {out && manifest && displayOut && plan ? (
            <section
              ref={resultsRef}
              className="scroll-mt-4"
              aria-labelledby="results-heading"
            >
              <div
                aria-live="polite"
                className={`flex flex-col gap-4 transition-opacity duration-200 ${
                  stale ? "opacity-60" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 id="results-heading" className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {t.results.heading}
                  </h2>
                  {!showForm ? (
                    <Button variant="outline" size="sm" onClick={openForm}>
                      <Pencil className="size-3.5" aria-hidden />
                      {t.editNumbers}
                    </Button>
                  ) : null}
                </div>
                {stale ? (
                  <p className="rounded-[var(--radius-md)] bg-(--mark) px-3 py-2 text-sm text-(--mark-foreground)">
                    {t.stale}
                  </p>
                ) : null}
                <Results
                  out={displayOut}
                  altOut={altOut}
                  manifest={manifest}
                  plan={plan}
                  strings={t}
                  lang={lang}
                  targetPct={form.targetPct}
                  whatIf={whatIf}
                  onWhatIfChange={setWhatIf}
                  portLabel={routeById(form.routeId).label[lang].split(" (")[0]}
                  runId={simCount}
                  productName={form.productText || (lang === "es" ? categoryById(form.categoryId)?.es : categoryById(form.categoryId)?.en) || ""}
                  categoryLabel={
                    lang === "es"
                      ? (categoryById(form.categoryId)?.es ?? form.categoryId).split(" (")[0]
                      : (categoryById(form.categoryId)?.en ?? form.categoryId)
                  }
                  units={form.units}
                  salePriceBs={form.saleMode}
                  fobUnitUsd={form.fobMode}
                  fxPay={form.fxPayMode}
                />
              </div>
            </section>
          ) : null}
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground lg:flex-row lg:items-baseline lg:justify-between lg:px-10">
            <p className="max-w-3xl">{t.results.limits}</p>
            <a
              className="underline decoration-border underline-offset-4 hover:text-foreground"
              href="https://github.com/jeloskaisabel/LandedOdds#readme"
              target="_blank"
              rel="noreferrer"
            >
              {t.footer.readme}
            </a>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
