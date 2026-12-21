import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { verdictTone } from "../engine";
import { DetailTabs } from "./DetailTabs";
import { EXAMPLE_ORDER } from "./examples";
import { fill } from "./i18n";
import { Header } from "./Header";
import { winsOfTen } from "./live";
import { MobileVerdictBar } from "./MobileVerdictBar";
import { Results } from "./Results";
import { SimulatorForm } from "./SimulatorForm";
import { useBuilder } from "./useBuilder";

export function App() {
  const b = useBuilder();

  return (
    <TooltipProvider delayDuration={200}>
      <div id="top" className="min-h-svh bg-background font-sans text-foreground">
        <Header lang={b.lang} setLang={b.setLang} strings={b.t} fx={b.fx} />

        <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 lg:px-10 lg:pb-16">
          <section className="max-w-5xl">
            <h1 className="text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
              {b.t.tagline}
            </h1>
          </section>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <section className="lg:col-span-5" aria-labelledby="builder-heading">
              <h2 id="builder-heading" className="sr-only">
                {b.t.form.heading}
              </h2>
              <SimulatorForm
                form={b.form}
                onFormChange={b.onFormChange}
                onExample={b.onExample}
                onScrubStart={b.beginScrub}
                onScrubEnd={b.endScrub}
                errors={b.errors}
                strings={b.t}
                lang={b.lang}
                plan={b.formPlan}
                fxLabel={b.fxLabel}
                out={b.out}
                altOut={b.altOut}
              />
            </section>

            <section className="lg:col-span-7" aria-labelledby="results-heading">
              <h2 id="results-heading" className="sr-only">
                {b.t.results.heading}
              </h2>
              {b.out && b.manifest && b.report ? (
                <Results
                  out={b.out}
                  altOut={b.altOut}
                  manifest={b.manifest}
                  plan={b.activePlan}
                  report={b.report}
                  strings={b.t}
                  lang={b.lang}
                  targetPct={b.activeForm.targetPct}
                  whatIf={b.whatIf}
                  onWhatIfChange={b.setWhatIf}
                  portLabel={b.routeLabel}
                  journeyKey={b.journeyKey}
                  showJourney={b.showJourney}
                  change={b.change}
                  fobSource={b.activeForm.fobSource}
                  fxLabel={b.fxLabel}
                />
              ) : !b.hasProduct ? (
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                      {b.form.productText.trim()
                        ? b.t.results.analyzeFirst
                        : b.t.results.firstScreen}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {EXAMPLE_ORDER.map((key) => (
                        <Button
                          key={key}
                          type="button"
                          variant={key === "earbuds" ? "default" : "outline"}
                          size="sm"
                          onClick={() => b.onExample(key)}
                        >
                          {b.t.examples[key]}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : b.saleMissing ? (
                <Card className="border-dashed">
                  <CardContent className="py-10 text-center">
                    <p className="mx-auto max-w-sm text-sm font-medium text-foreground">
                      {fill(b.t.results.saleNeededLong, {
                        product:
                          b.form.productShort.trim().toLowerCase() ||
                          b.form.productText.slice(0, 40),
                      })}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-dashed">
                  <CardContent className="py-10 text-center">
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                      {b.errors.length > 0 ? b.errors.join(" ") : b.t.results.empty}
                    </p>
                  </CardContent>
                </Card>
              )}
            </section>
          </div>

          {b.out && b.manifest && b.report ? (
            <section id="detail" className="mt-10 scroll-mt-20" aria-labelledby="detail-heading">
              <h2
                id="detail-heading"
                className="mb-3 font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground"
              >
                {b.t.results.detailHeading}
              </h2>
              <DetailTabs out={b.out} strings={b.t} lang={b.lang} />
            </section>
          ) : null}
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground lg:flex-row lg:items-baseline lg:justify-between lg:px-10">
            <p className="max-w-3xl">{b.t.results.limits}</p>
            <a
              className="underline decoration-border underline-offset-4 hover:text-foreground"
              href="https://github.com/jeloskaisabel/LandedOdds#readme"
              target="_blank"
              rel="noreferrer"
            >
              {b.t.footer.readme}
            </a>
          </div>
        </footer>

        {b.out ? (
          <MobileVerdictBar
            wins={winsOfTen(b.out)}
            tone={verdictTone(winsOfTen(b.out), b.out.realMargin.p50)}
            strings={b.t}
          />
        ) : null}
      </div>
    </TooltipProvider>
  );
}
