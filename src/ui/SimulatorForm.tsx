import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Factory,
  Headphones,
  Package,
  Puzzle,
  Shirt,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import {
  CATEGORIES,
  categoryById,
  fxData,
  SHIPPING,
  type Category,
  type ShippingMode,
} from "../data";
import { legalCheck, type Condition, type LegalIssue } from "../data/legal";
import { parseListingOffline, type ClassifyResult } from "../ai/classify";
import {
  DEFAULT_ROUTE_ID,
  routeById,
  routeTransport,
  ROUTES,
  type Route,
} from "../data/routes";
import { fill, type Lang, type Strings } from "./i18n";
import { priceRange, type AlibabaCard } from "./alibaba";
import { ProductSearch } from "./ProductSearch";
import {
  affordableUnits,
  freightRangeFor,
  parseMoq,
  planFor,
  TODAY_ISO,
} from "./plan";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import { Textarea } from "@/components/ui/textarea";

export interface FormState {
  productText: string;
  categoryId: string;
  routeId: string;
  units: number;
  fobMin: number;
  fobMode: number;
  fobMax: number;
  freightMin: number;
  freightMode: number;
  freightMax: number;
  /** Inland leg to La Paz (USD per shipment): min / likely / max (route + delay risk). */
  transportMin: number;
  internalTransportUsd: number;
  transportMax: number;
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
  condition: Condition;
  capitalUsd: number;
  weightKg: number;
  /** "auto" derives the mode from order size; the user can force one. */
  shippingMode: ShippingMode | "auto";
  /** Supplier MOQ parsed from the pasted listing (0 = unknown). */
  moq: number;
}

/** Automatic uncertainty around the single numbers the guided flow asks for. */
export const AUTO_FOB_SPREAD = 0.1;
export const AUTO_SALE_DOWN = 0.2;
export const AUTO_SALE_UP = 0.1;

const round2 = (v: number) => Math.round(v * 100) / 100;

export function withAutoFob(f: FormState, mode: number): FormState {
  return {
    ...f,
    fobMode: mode,
    fobMin: round2(mode * (1 - AUTO_FOB_SPREAD)),
    fobMax: round2(mode * (1 + AUTO_FOB_SPREAD)),
  };
}

export function withAutoSale(f: FormState, mode: number): FormState {
  return {
    ...f,
    saleMode: mode,
    saleMin: round2(mode * (1 - AUTO_SALE_DOWN)),
    saleMax: round2(mode * (1 + AUTO_SALE_UP)),
  };
}

function categoryFreight(
  cat: Category,
): Pick<FormState, "freightMin" | "freightMode" | "freightMax"> {
  const [min, mode, max] = cat.freightUsdRange;
  return { freightMin: min, freightMode: mode, freightMax: max };
}

/** Category and route together decide freight, duty, inland transport and delay risk. */
export function applyRoute(f: FormState, cat: Category, routeId: string): FormState {
  const route = routeById(routeId);
  const rt = routeTransport(cat, route);
  return {
    ...f,
    routeId: route.id,
    ...categoryFreight(cat),
    internalTransportUsd: round2(rt.range.mode),
    transportMin: round2(rt.range.min),
    transportMax: round2(rt.range.max),
  };
}

export function applyCategory(f: FormState, cat: Category): FormState {
  return {
    ...applyRoute(f, cat, f.routeId),
    categoryId: cat.id,
    gaRatePct: Math.round(((cat.gaRange[0] + cat.gaRange[1]) / 2) * 100),
  };
}

/** Demo defaults match sample product #1 (bluetooth earbuds). */
/** Freight range always follows the effective shipping mode (courier or category sea). */
export function normalize(f: FormState): FormState {
  const [min, mode, max] = freightRangeFor(f);
  return { ...f, freightMin: min, freightMode: mode, freightMax: max };
}

export function initialForm(): FormState {
  const cat = CATEGORIES[0];
  const route = routeById(DEFAULT_ROUTE_ID);
  const rt = routeTransport(cat, route);
  const base: FormState = {
    productText: "",
    categoryId: cat.id,
    routeId: route.id,
    units: 200,
    fobMin: 0,
    fobMode: 3.2,
    fobMax: 0,
    ...categoryFreight(cat),
    transportMin: round2(rt.range.min),
    internalTransportUsd: round2(rt.range.mode),
    transportMax: round2(rt.range.max),
    gaRatePct: Math.round(((cat.gaRange[0] + cat.gaRange[1]) / 2) * 100),
    saleMin: 0,
    saleMode: 80,
    saleMax: 0,
    unitsPerMonth: 40,
    fxToday: fxData.official,
    fxPayMin: fxData.suggestedScenario.min,
    fxPayMode: fxData.suggestedScenario.mode,
    fxPayMax: fxData.suggestedScenario.max,
    contrabandPct: 0,
    targetPct: 30,
    condition: "new",
    capitalUsd: 1000,
    weightKg: 10,
    shippingMode: "auto",
    moq: 0,
  };
  return normalize(withAutoSale(withAutoFob(base, base.fobMode), base.saleMode));
}

/** The example the hero button loads: bluetooth earbuds from Alibaba. */
export const EXAMPLE_PRODUCT_TEXT =
  "Audífonos bluetooth, 200 unidades, $us 3,20 c/u en Alibaba";

export type ExampleKey = "earbuds" | "toys" | "apparel" | "tools";

export const EXAMPLE_CHIPS: Array<{
  key: ExampleKey;
  text: string;
  categoryId: string;
  units: number;
  fob: number;
  sale: number;
}> = [
  { key: "earbuds", text: EXAMPLE_PRODUCT_TEXT, categoryId: "electronics_small", units: 200, fob: 3.2, sale: 80 },
  { key: "toys", text: "Juguetes didácticos, 300 unidades, $us 2,50 c/u en Alibaba", categoryId: "toys", units: 300, fob: 2.5, sale: 110 },
  { key: "apparel", text: "Poleras de algodón, 200 unidades, $us 4,50 c/u en Alibaba", categoryId: "apparel", units: 200, fob: 4.5, sale: 180 },
  { key: "tools", text: "Juego de destornilladores, 150 unidades, $us 6,00 c/u en Alibaba", categoryId: "tools_hardware", units: 150, fob: 6, sale: 200 },
];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  electronics_small: Headphones,
  toys: Puzzle,
  tools_hardware: Wrench,
  apparel: Shirt,
  machinery: Factory,
  raw_materials: Package,
};

const LAST_SCREEN = 5;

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

/** One big question per screen: large monospace input with its unit. */
function BigQuestion({
  id,
  title,
  hint,
  unit,
  value,
  onChange,
  step,
}: {
  id: string;
  title: string;
  hint: string;
  unit: string;
  value: number;
  onChange: (v: number) => void;
  step: number;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Label htmlFor={id} className="text-xl font-semibold leading-snug text-foreground">
        {title}
      </Label>
      <div className="flex items-end gap-3">
        <NumberInput
          id={id}
          value={value}
          onValueChange={onChange}
          step={step}
          className="h-14 max-w-[12rem] font-mono text-2xl font-medium tabular-nums"
        />
        <span className="pb-3 font-mono text-sm text-muted-foreground">{unit}</span>
      </div>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}

export function SimulatorForm({
  form,
  setForm,
  strings,
  lang,
  errors,
  onSubmit,
  screen,
  setScreen,
}: {
  form: FormState;
  setForm: (f: FormState) => void;
  strings: Strings;
  lang: Lang;
  errors: string[];
  onSubmit: () => void;
  screen: number;
  setScreen: (n: number) => void;
}) {
  const t = strings.form;
  const [stepError, setStepError] = useState<string | null>(null);
  const [ai, setAi] = useState<{
    state: "idle" | "working" | "done" | "error";
    model?: string;
    ms?: number;
    confidence?: number;
    question?: string | null;
    offline?: boolean;
    error?: string;
  }>({ state: "idle" });
  const cat = categoryById(form.categoryId) ?? CATEGORIES[0];
  const route = routeById(form.routeId);
  const rt = routeTransport(cat, route);
  const patch = (p: Partial<FormState>) => setForm(normalize({ ...form, ...p }));
  const labels: [string, string, string] = [t.min, t.mode, t.max];
  const plan = planFor(form, TODAY_ISO);
  const legal: LegalIssue[] = legalCheck({
    condition: form.condition,
    productText: form.productText,
    categoryId: form.categoryId,
    lang,
  });
  const blocked = legal.some((i) => i.level === "blocked");
  const maxUnits = affordableUnits(form, plan);
  const modeSpec = SHIPPING.modes[plan.mode];

  const applyClassify = (r: ClassifyResult) => {
    const nextCat = r.category ? categoryById(r.category) : undefined;
    let f = nextCat ? applyCategory(form, nextCat) : form;
    const mid = r.fobUsd.min > 0 ? round2((r.fobUsd.min + r.fobUsd.max) / 2) : f.fobMode;
    f = {
      ...f,
      productText: r.productName || f.productText,
      units: r.unitsSuggested || f.units,
      moq: r.moq || f.moq,
      fobMin: r.fobUsd.min > 0 ? r.fobUsd.min : f.fobMin,
      fobMode: mid,
      fobMax: r.fobUsd.max > 0 ? r.fobUsd.max : f.fobMax,
    };
    setForm(normalize(f));
    setAi({
      state: "done",
      model: r.model,
      ms: r.ms,
      confidence: r.confidence,
      question: r.question,
      offline: r.source === "offline",
    });
  };

  const analyze = async (payload: { text?: string; imageBase64?: string; mime?: string }) => {
    setAi({ state: "working" });
    try {
      const res = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as Partial<ClassifyResult> & { error?: string; message?: string };
      if (!res.ok || data.error || !data.productName) {
        if (payload.text && !payload.imageBase64) {
          // API down: same deterministic parser in the browser.
          applyClassify(parseListingOffline(payload.text));
          return;
        }
        setAi({ state: "error", error: data.message ?? t.q1.aiFailed });
        return;
      }
      applyClassify(data as ClassifyResult);
    } catch {
      if (payload.text && !payload.imageBase64) {
        applyClassify(parseListingOffline(payload.text));
        return;
      }
      setAi({ state: "error", error: t.q1.aiFailed });
    }
  };

  const onScreenshot = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const b64 = String(reader.result).split(",")[1] ?? "";
      void analyze({ imageBase64: b64, mime: file.type || "image/png" });
    };
    reader.readAsDataURL(file);
  };

  const next = () => {
    setStepError(null);
    if (screen === 0 && blocked) return;
    if (screen === 1 && form.capitalUsd <= 0) {
      setStepError(t.validationPositive);
      return;
    }
    if (screen === 2 && form.units < 1) {
      setStepError(t.validationUnits);
      return;
    }
    if (screen === 3 && form.fobMode <= 0) {
      setStepError(t.validationPositive);
      return;
    }
    if (screen === 4 && form.saleMode <= 0) {
      setStepError(t.validationPositive);
      return;
    }
    setScreen(Math.min(screen + 1, LAST_SCREEN));
  };

  const back = () => {
    setStepError(null);
    setScreen(Math.max(screen - 1, 0));
  };

  const pickChip = (chip: (typeof EXAMPLE_CHIPS)[number]) => {
    const nextCat = categoryById(chip.categoryId) ?? cat;
    let f = applyCategory(form, nextCat);
    f = withAutoFob(f, chip.fob);
    f = withAutoSale(f, chip.sale);
    setForm(normalize({ ...f, units: chip.units, productText: chip.text, moq: 0 }));
  };

  /** Picking an Alibaba card fills the product name, FOB tiers and MOQ. */
  const pickAlibaba = (card: AlibabaCard) => {
    const range = priceRange(card);
    let f: FormState = {
      ...form,
      productText: card.title,
      moq: card.minimum_order > 0 ? card.minimum_order : form.moq,
    };
    if (range) {
      f = {
        ...f,
        fobMin: round2(range.min),
        fobMode: round2((range.min + range.max) / 2),
        fobMax: round2(range.max),
      };
    }
    setForm(normalize(f));
  };

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (screen < LAST_SCREEN) next();
        else onSubmit();
      }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="form-heading" className="text-lg font-semibold text-foreground">
          {t.heading}
        </h2>
        <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
          {screen === 0 ? fill(t.stepOf, { n: 1 }) : fill(t.questionOf, { n: screen })}
        </span>
      </div>

      {screen === 0 && (
        <section className="flex flex-col gap-5" aria-labelledby="q1-title">
          <div className="flex flex-col gap-3">
            <Label htmlFor="productText" id="q1-title" className="text-xl font-semibold leading-snug text-foreground">
              {t.q1.title}
            </Label>
            <Textarea
              id="productText"
              rows={2}
              placeholder={t.productTextHint}
              value={form.productText}
              onChange={(e) => patch({ productText: e.target.value, moq: parseMoq(e.target.value) })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  next();
                }
              }}
            />
            <p className="text-sm text-muted-foreground">{t.q1.hint}</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!form.productText.trim() || ai.state === "working"}
                onClick={() => void analyze({ text: form.productText })}
              >
                {ai.state === "working" ? t.q1.aiWorking : t.q1.aiAnalyze}
              </Button>
              <label className="inline-flex h-8 cursor-pointer items-center rounded-[var(--radius-md)] border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-accent">
                {t.q1.aiUpload}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => onScreenshot(e.target.files?.[0])}
                />
              </label>
            </div>
            {ai.state === "done" ? (
              <div className="rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-xs leading-relaxed text-foreground">
                <p className="font-mono">
                  {ai.model} · {ai.ms} ms ·{" "}
                  {fill(t.q1.aiConfidence, { pct: Math.round((ai.confidence ?? 0) * 100) })}
                </p>
                <p>{ai.offline ? t.q1.aiOfflineNote : t.q1.aiApplied}</p>
                {ai.question ? <p className="text-warning-text">{fill(t.q1.aiQuestionLabel, { q: ai.question })}</p> : null}
              </div>
            ) : null}
            {ai.state === "error" ? (
              <p className="text-xs font-medium text-destructive-text">{ai.error}</p>
            ) : null}
            <ProductSearch
              query={form.productText}
              lang={lang}
              strings={strings}
              onPick={pickAlibaba}
            />
          </div>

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

          <div className="flex flex-col gap-2">
            <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
              {t.q1.examplesLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_CHIPS.map((chip) => (
                <Button
                  key={chip.key}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => pickChip(chip)}
                >
                  {t.q1.chips[chip.key]}
                </Button>
              ))}
            </div>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-foreground">{t.q1.categoryLabel}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((c) => {
                const Icon = CATEGORY_ICONS[c.id] ?? Package;
                const selected = c.id === form.categoryId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setForm(normalize(applyCategory(form, c)))}
                    className={`flex flex-col items-start gap-2 rounded-[var(--radius-md)] border p-3 text-left transition-colors duration-150 ${
                      selected
                        ? "border-primary bg-card shadow-(--pill-edge)"
                        : "border-border bg-card/60 hover:bg-card"
                    }`}
                  >
                    <Icon
                      className={`size-5 ${selected ? "text-primary-text" : "text-muted-foreground"}`}
                      aria-hidden
                    />
                    <span className="text-sm font-medium leading-snug text-foreground">
                      {(lang === "es" ? c.es : c.en).split(" (")[0]}
                    </span>
                    <span className="font-mono text-[0.6875rem] text-muted-foreground">
                      {fill(t.q1.categoryDuty, {
                        min: Math.round(c.gaRange[0] * 100),
                        max: Math.round(c.gaRange[1] * 100),
                      })}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">{t.q1.categoryHint}</p>
          </fieldset>

          {legal.length > 0 ? (
            <div className="flex flex-col gap-2" role="status">
              {legal.map((issue) => (
                <div
                  key={issue.id}
                  className={`rounded-[var(--radius-md)] border p-3 text-sm ${
                    issue.level === "blocked"
                      ? "border-destructive/50 bg-destructive/5 text-destructive-text"
                      : issue.level === "out-of-scope"
                        ? "border-border bg-card text-muted-foreground"
                        : "border-warning-text/50 bg-warning-text/5 text-foreground"
                  }`}
                >
                  <p className="font-semibold">{issue.title}</p>
                  <p className="mt-1 text-xs leading-relaxed">{issue.detail}</p>
                  {issue.rule ? (
                    <p className="mt-1 font-mono text-[0.6875rem]">{fill(t.q1.legalRule, { rule: issue.rule })}</p>
                  ) : null}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {issue.verify ? (
                      <span className="rounded-[var(--radius-sm)] border border-current px-1.5 py-0.5 font-mono text-[0.625rem] uppercase tracking-wide">
                        {t.q1.legalVerify}
                      </span>
                    ) : null}
                    {issue.source ? (
                      <a
                        href={issue.source}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs underline decoration-border underline-offset-4"
                      >
                        {t.q1.legalSource}
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">{t.q1.legalNote}</p>
        </section>
      )}

      {screen === 1 && (
        <div className="flex flex-col gap-4">
          <BigQuestion
            id="capitalUsd"
            title={t.q1.capitalTitle}
            hint={t.q1.capitalHint}
            unit="$us"
            value={form.capitalUsd}
            onChange={(v) => patch({ capitalUsd: v })}
            step={50}
          />
          <div className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-sm text-foreground">
            {maxUnits > 0 ? (
              <>
                <p>
                  {fill(t.q1.capitalReach, {
                    capital: form.capitalUsd.toLocaleString(lang === "es" ? "es-BO" : "en-US"),
                    n: maxUnits,
                  })}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  onClick={() => patch({ units: maxUnits })}
                >
                  {fill(t.q1.capitalUse, { n: maxUnits })}
                </Button>
              </>
            ) : (
              <p>
                {fill(t.q1.capitalNone, {
                  capital: form.capitalUsd.toLocaleString(lang === "es" ? "es-BO" : "en-US"),
                })}
              </p>
            )}
            {form.moq > 0 && form.moq > maxUnits ? (
              <p className="text-xs font-medium text-warning-text">
                {fill(t.q1.moqWarn, { moq: form.moq, n: maxUnits })}
              </p>
            ) : null}
          </div>
        </div>
      )}

      {screen === 2 && (
        <div className="flex flex-col gap-3">
          <BigQuestion
            id="units"
            title={t.q2.title}
            hint={t.q2.hint}
            unit={t.q2.unit}
            value={form.units}
            onChange={(v) => patch({ units: v })}
            step={10}
          />
          {form.moq > 0 && form.moq > maxUnits ? (
            <p className="text-xs font-medium text-warning-text">
              {fill(t.q1.moqWarn, { moq: form.moq, n: maxUnits })}
            </p>
          ) : null}
        </div>
      )}

      {screen === 3 && (
        <BigQuestion
          id="fobMode"
          title={t.q3.title}
          hint={t.q3.hint}
          unit={t.q3.unit}
          value={form.fobMode}
          onChange={(v) => setForm(normalize(withAutoFob(form, v)))}
          step={0.1}
        />
      )}

      {screen === 4 && (
        <BigQuestion
          id="saleMode"
          title={t.q4.title}
          hint={t.q4.hint}
          unit={t.q4.unit}
          value={form.saleMode}
          onChange={(v) => setForm(normalize(withAutoSale(form, v)))}
          step={5}
        />
      )}

      {screen === 5 && (
        <section className="flex flex-col gap-6" aria-labelledby="q5-title">
          <div className="flex flex-col gap-3">
            <Label htmlFor="unitsPerMonth" id="q5-title" className="text-xl font-semibold leading-snug text-foreground">
              {t.q5.title}
            </Label>
            <div className="flex items-center gap-4">
              <input
                id="unitsPerMonth"
                type="range"
                min={5}
                max={300}
                step={5}
                value={Math.min(Math.max(form.unitsPerMonth, 5), 300)}
                onChange={(e) => patch({ unitsPerMonth: Number(e.target.value) })}
                className="h-2 w-full max-w-xs cursor-pointer accent-[var(--primary)]"
              />
              <span className="font-mono text-lg font-medium tabular-nums text-foreground">
                {form.unitsPerMonth}
              </span>
              <span className="font-mono text-xs text-muted-foreground">{t.q5.unit}</span>
            </div>
            <p className="text-sm text-muted-foreground">{t.q5.hint}</p>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-foreground">{t.q5.routeLabel}</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {ROUTES.map((r: Route) => {
                const selected = r.id === form.routeId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setForm(normalize(applyRoute(form, cat, r.id)))}
                    className={`flex flex-col items-start gap-1 rounded-[var(--radius-md)] border p-3 text-left transition-colors duration-150 ${
                      selected
                        ? "border-primary bg-card shadow-(--pill-edge)"
                        : "border-border bg-card/60 hover:bg-card"
                    }`}
                  >
                    <span className="text-sm font-medium leading-snug text-foreground">
                      {r.label[lang]}
                    </span>
                    {r.roadKmToLaPaz !== null ? (
                      <span className="font-mono text-[0.6875rem] text-muted-foreground">
                        {fill(t.q5.routeKm, { km: r.roadKmToLaPaz })}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-snug text-muted-foreground">
              {fill(
                rt.container ? t.q5.routeContainer : t.q5.routeConsolidated,
                { max: route.delayDays.max, perDay: rt.perDayUsd, free: rt.freeDays },
              )}
            </p>
            <p className="text-xs text-muted-foreground">{t.q5.routeHint}</p>
          </fieldset>

          <p className="rounded-[var(--radius-md)] border border-border bg-card/60 px-3 py-2 text-sm text-foreground">
            {fill(t.q1.shippingNow, { mode: lang === "es" ? modeSpec.es : modeSpec.en })}
          </p>

          <p className="rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            {t.uncertainty}
          </p>

          <details className="rounded-[var(--radius-md)] border border-border bg-card/60 px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium text-foreground">
              {t.advanced}
            </summary>
            <p className="mt-1 text-xs text-muted-foreground">{t.advancedHint}</p>
            <div className="mt-4 flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                onChange={(v) => patch({ fobMin: v[0], fobMode: v[1], fobMax: v[2] })}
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
              </div>
            </div>
          </details>
        </section>
      )}

      {(stepError || errors.length > 0) && (
        <div className="rounded-[var(--radius-md)] border border-destructive/40 bg-destructive/5 p-3" role="alert">
          {stepError ? (
            <p className="text-sm font-medium text-destructive-text">{stepError}</p>
          ) : (
            <>
              <strong className="text-sm font-semibold text-destructive-text">{t.errors}</strong>
              <ul className="mt-1 list-inside list-disc text-sm text-destructive-text">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="flex items-center gap-3">
        {screen > 0 && (
          <Button type="button" variant="outline" size="lg" onClick={back}>
            <ArrowLeft className="size-4" aria-hidden />
            {t.back}
          </Button>
        )}
        {screen < LAST_SCREEN ? (
          <Button
            type="submit"
            size="lg"
            className="flex-1 sm:flex-none"
            disabled={screen === 0 && blocked}
          >
            {t.next}
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        ) : (
          <Button type="submit" size="lg" className="flex-1">
            {t.simulate}
          </Button>
        )}
      </div>
    </form>
  );
}
