import { useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import type { SimOutputs } from "../engine";
import { categoryById, CATEGORIES } from "../data";
import { ROUTES } from "../data/routes";
import { bs, num, usd } from "./format";
import { applyRoute, shortRouteLabel, type FormState } from "./form";
import { fill, type Lang, type Strings } from "./i18n";
import { affordableUnits, type Plan } from "./plan";
import { RouteOptions } from "./RouteOptions";
import { ScrubChip } from "./ScrubChip";
import { SentenceWarnings } from "./SentenceWarnings";
import { makeSentenceSetters, type ChangeForm } from "./sentenceSetters";

/**
 * The order as one editable sentence: every underlined value is a chip you can
 * drag, tap to type or adjust with arrow keys. Route chip has 3 options.
 */
export function OrderSentence({
  form,
  onFormChange,
  onScrubStart,
  onScrubEnd,
  strings,
  lang,
  plan,
  fxLabel,
  out,
  altOut,
}: {
  form: FormState;
  onFormChange: ChangeForm;
  onScrubStart: () => void;
  onScrubEnd: () => void;
  strings: Strings;
  lang: Lang;
  plan: Plan;
  fxLabel: string;
  out: SimOutputs | null;
  altOut: SimOutputs | null;
}) {
  const s = strings.sentence;
  const [routeOpen, setRouteOpen] = useState(false);
  const cat = categoryById(form.categoryId) ?? CATEGORIES[0];
  const maxUnits = affordableUnits(form, plan);
  const noun = (strings.categoryNouns as Record<string, string>)[form.categoryId] ?? "";
  const routeText = shortRouteLabel(form.routeId, lang);

  const unitsText = num(form.units, lang, 0);
  const fobText = usd(form.fobMode, lang, 2);
  const saleText = bs(form.saleMode, lang, 0);
  const capitalText = usd(form.capitalUsd, lang, 0);

  const { setUnits, setFob, setSale, setCapital } = makeSentenceSetters(
    form,
    onFormChange,
    lang,
  );

  const setRoute = (id: string) => {
    onFormChange(applyRoute(form, cat, id), {
      field: "route",
      direction: "same",
      valueLabel: shortRouteLabel(id, lang),
    });
    setRouteOpen(false);
  };

  const cycleRoute = (delta: number) => {
    const idx = ROUTES.findIndex((r) => r.id === form.routeId);
    const next = ROUTES[(idx + delta + ROUTES.length) % ROUTES.length];
    setRoute(next.id);
  };

  return (
    <Card className="gap-4">
      <CardContent className="flex flex-col gap-4">
        <p className="text-base leading-loose text-foreground sm:text-lg sm:leading-loose">
          <span>{s.lead} </span>
          <ScrubChip
            value={form.units}
            display={unitsText}
            step={10}
            min={1}
            decimals={0}
            ariaLabel={fill(s.ariaUnits, { v: unitsText })}
            onValueChange={setUnits}
            onScrubStart={onScrubStart}
            onScrubEnd={onScrubEnd}
          />
          <span>
            {" "}
            {noun} {s.at}{" "}
          </span>
          <ScrubChip
            value={form.fobMode}
            display={fobText}
            step={0.05}
            min={0.01}
            decimals={2}
            ariaLabel={fill(s.ariaFob, { v: fobText })}
            onValueChange={setFob}
            onScrubStart={onScrubStart}
            onScrubEnd={onScrubEnd}
          />
          <span> {s.afterFob} </span>
          <button
            type="button"
            aria-expanded={routeOpen}
            aria-label={fill(s.ariaRoute, { v: routeText })}
            onClick={() => setRouteOpen((o) => !o)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault();
                cycleRoute(-1);
              } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                e.preventDefault();
                cycleRoute(1);
              }
            }}
            className="inline-flex rounded-sm px-0.5 font-mono font-semibold tabular-nums text-foreground underline decoration-primary/70 decoration-2 underline-offset-4 transition-colors duration-150 hover:bg-(--mark) hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {routeText}
          </button>
          <span>{s.afterRoute} </span>
          <ScrubChip
            value={form.saleMode}
            display={saleText}
            step={1}
            min={0}
            decimals={0}
            ariaLabel={fill(s.ariaSale, { v: saleText })}
            onValueChange={setSale}
            onScrubStart={onScrubStart}
            onScrubEnd={onScrubEnd}
          />
          <span> {s.afterSale} </span>
          <ScrubChip
            value={form.capitalUsd}
            display={capitalText}
            step={50}
            min={0}
            decimals={0}
            ariaLabel={fill(s.ariaCapital, { v: capitalText })}
            onValueChange={setCapital}
            onScrubStart={onScrubStart}
            onScrubEnd={onScrubEnd}
          />
          <span> {s.afterCapital}</span>
        </p>

        <p className="text-xs text-muted-foreground">{s.hint}</p>

        {routeOpen ? (
          <RouteOptions
            form={form}
            cat={cat}
            onSelect={setRoute}
            strings={strings}
            lang={lang}
          />
        ) : null}

        <SentenceWarnings
          form={form}
          plan={plan}
          out={out}
          altOut={altOut}
          strings={strings}
          lang={lang}
          fxLabel={fxLabel}
          maxUnits={maxUnits}
          onUseUnits={(n) => setUnits(n, "commit")}
        />
      </CardContent>
    </Card>
  );
}
