import { useEffect, useRef, useState } from "react";

import { Steps } from "@/components/ui/steps";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { simulate, validateInputs, type SimInputs, type SimOutputs } from "../engine";
import { localizeError, strings, type Lang } from "./i18n";
import { buildManifest, type Manifest } from "./manifest";
import { EXAMPLE_PRODUCT_TEXT, initialForm, SimulatorForm, type FormState } from "./SimulatorForm";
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
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [stale, setStale] = useState(false);
  const [touchedNumbers, setTouchedNumbers] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const t = strings[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setForm = (f: FormState) => {
    setFormState(f);
    setTouchedNumbers(true);
    if (out) setStale(true);
  };

  const run = (f: FormState) => {
    const inputs = toSimInputs(f);
    const codes = validateInputs(inputs);
    if (f.units < 1) codes.unshift("ui:unitsAtLeast1");
    const localized = codes.map((c) =>
      c === "ui:unitsAtLeast1" ? t.validation.unitsAtLeast1 : localizeError(c, t),
    );
    setErrors(localized);
    setStale(false);
    if (codes.length === 0) {
      setOut(simulate(inputs));
      setManifest(buildManifest(f));
    } else {
      setOut(null);
      setManifest(null);
    }
    return codes.length === 0;
  };

  const scrollToResults = () => {
    // On mobile the verdict follows the form: bring it into view.
    if (window.innerWidth < 1024) {
      requestAnimationFrame(() =>
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  };

  const onSubmit = () => {
    if (run(form)) scrollToResults();
  };

  const tryExample = () => {
    const f = { ...initialForm(), productText: EXAMPLE_PRODUCT_TEXT };
    setFormState(f);
    setTouchedNumbers(true);
    if (run(f)) scrollToResults();
  };

  const currentStep = out && !stale ? 2 : touchedNumbers ? 1 : 0;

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
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLang(lang === "es" ? "en" : "es")}
            >
              {t.langToggle}
            </Button>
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
              { title: t.steps.product },
              { title: t.steps.numbers },
              { title: t.steps.verdict },
            ]}
          />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <section className="lg:col-span-5" aria-labelledby="form-heading">
              <SimulatorForm
                form={form}
                setForm={setForm}
                strings={t}
                lang={lang}
                errors={errors}
                onSubmit={onSubmit}
              />
            </section>

            <section
              ref={resultsRef}
              className="scroll-mt-4 lg:col-span-7"
              aria-labelledby="results-heading"
            >
              <h2 id="results-heading" className="sr-only">
                {t.results.heading}
              </h2>
              {out && manifest ? (
                <div
                  aria-live="polite"
                  className={`results-pane flex flex-col gap-4 transition-opacity duration-200 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1 ${
                    stale ? "opacity-60" : ""
                  }`}
                >
                  {stale ? (
                    <p className="rounded-[var(--radius-md)] bg-(--mark) px-3 py-2 text-sm text-(--mark-foreground)">
                      {t.stale}
                    </p>
                  ) : null}
                  <Results out={out} manifest={manifest} strings={t} lang={lang} targetPct={form.targetPct} />
                </div>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="py-10 text-center">
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                      {t.results.empty}
                    </p>
                  </CardContent>
                </Card>
              )}
            </section>
          </div>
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
