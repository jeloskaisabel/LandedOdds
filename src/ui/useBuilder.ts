import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { NO_WHAT_IF, type WhatIf } from "@/components/blocks/simulator/WhatIf";
import { categoryById } from "../data";
import { isBlocked, legalCheck } from "../data/legal";
import { simulate, validateInputs, type SimOutputs } from "../engine";
import { buildReportJson } from "../ai/report";
import type { ReportJson } from "../ai/guard";
import { exampleForm, type ExampleKey } from "./examples";
import { fetchFx, FX_FALLBACK, type FxRate } from "./fx";
import { shortDate } from "./format";
import { initialForm, normalize, shortRouteLabel, type FormState } from "./form";
import { fill, localizeError, strings, type Lang } from "./i18n";
import { applyWhatIf, toSimInputs } from "./inputs";
import { winsOfTen, type ChangeInfo, type LastEdit } from "./live";
import { buildManifest, type Manifest } from "./manifest";
import { planFor, TODAY_ISO } from "./plan";

/**
 * All live-builder state: 2,000 scenarios while scrubbing (150 ms debounce),
 * full 10,000 seed 42 on release and on normal edits, previous-verdict
 * comparison, FX fetch and derived plan/manifest/report.
 */
export function useBuilder() {
  const [lang, setLang] = useState<Lang>("es");
  const [form, setForm] = useState<FormState>(initialForm);
  const [whatIf, setWhatIf] = useState<WhatIf>(NO_WHAT_IF);
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubPreview, setScrubPreview] = useState<FormState | null>(null);
  const [lastEdit, setLastEdit] = useState<LastEdit | null>(null);
  const [change, setChange] = useState<ChangeInfo | null>(null);
  const [fx, setFx] = useState<FxRate | null>(null);
  const scrubTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevWins = useRef<number | null>(null);
  const t = strings[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let alive = true;
    void fetchFx().then((r) => {
      if (alive) setFx(r);
    });
    return () => {
      alive = false;
    };
  }, []);

  const clearScrubTimer = useCallback(() => {
    if (scrubTimer.current !== null) {
      clearTimeout(scrubTimer.current);
      scrubTimer.current = null;
    }
  }, []);

  useEffect(() => clearScrubTimer, [clearScrubTimer]);

  const activeForm = scrubbing && scrubPreview ? scrubPreview : form;
  const formPlan = useMemo(() => planFor(form, TODAY_ISO), [form]);
  const activePlan = useMemo(() => planFor(activeForm, TODAY_ISO), [activeForm]);

  const errors = useMemo(() => {
    const legal = legalCheck({
      condition: form.condition,
      productText: form.productText,
      categoryId: form.categoryId,
      lang,
    });
    if (isBlocked(legal)) {
      const blocked = legal.find((i) => i.level === "blocked")!;
      return [`${strings[lang].results.legalBlockedTitle}: ${blocked.title}`];
    }
    const codes = validateInputs(toSimInputs(normalize(form), formPlan));
    if (form.units < 1) codes.unshift("ui:unitsAtLeast1");
    return codes.map((c) =>
      c === "ui:unitsAtLeast1"
        ? strings[lang].validation.unitsAtLeast1
        : localizeError(c, strings[lang]),
    );
  }, [form, formPlan, lang]);

  // First screen: no verdict until the user picks an example or analyzes/types
  // a product. Missing sale price (Alibaba card / text without price): no
  // verdict until the user fills it.
  const hasProduct = form.productReady && form.productText.trim().length > 0;
  const saleMissing = hasProduct && form.saleMode <= 0;

  const sim = useMemo(() => {
    if (errors.length > 0 || !hasProduct || saleMissing) return null;
    const inputs = applyWhatIf(toSimInputs(activeForm, activePlan), whatIf);
    const n = scrubbing ? 2000 : 10000;
    try {
      const out = simulate(inputs, { n, seed: 42 });
      // Alternative scenario when the 0 % benefit expires before arrival:
      // "si el Gobierno lo renueva" (0 % rate) next to the honest main case.
      const altOut =
        activePlan.benefit && !activePlan.benefitActive
          ? simulate({ ...inputs, gaRate: activePlan.benefit.gaRate }, { n, seed: 42 })
          : null;
      return { out, altOut };
    } catch {
      return null;
    }
  }, [activeForm, activePlan, whatIf, scrubbing, errors.length, hasProduct, saleMissing]);

  const manifest: Manifest = useMemo(
    () => buildManifest(activeForm, activePlan),
    [activeForm, activePlan],
  );
  const out: SimOutputs | null = sim?.out ?? null;
  const altOut: SimOutputs | null = sim?.altOut ?? null;

  // One-line "what changed": compare each committed verdict with the previous one.
  useEffect(() => {
    if (scrubbing || !out) return;
    const wins = winsOfTen(out);
    const prev = prevWins.current;
    if (lastEdit) {
      if (prev !== null) setChange({ prevWins: prev, wins, edit: lastEdit });
      setLastEdit(null);
    }
    prevWins.current = wins;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out, scrubbing]);

  const onFormChange = useCallback(
    (next: FormState, meta: LastEdit | null, phase: "scrub" | "commit" = "commit") => {
      const f = normalize(next);
      setForm(f);
      if (meta) setLastEdit(meta);
      if (phase === "scrub") {
        if (!scrubbing) {
          setScrubPreview(f);
          setScrubbing(true);
        }
        clearScrubTimer();
        scrubTimer.current = setTimeout(() => setScrubPreview(f), 150);
      } else {
        clearScrubTimer();
        setScrubbing(false);
        setScrubPreview(null);
      }
    },
    [scrubbing, clearScrubTimer],
  );

  const beginScrub = useCallback(() => {
    clearScrubTimer();
    setScrubPreview(form);
    setScrubbing(true);
  }, [form, clearScrubTimer]);

  const endScrub = useCallback(() => {
    clearScrubTimer();
    setScrubbing(false);
    setScrubPreview(null);
  }, [clearScrubTimer]);

  const onExample = (key: ExampleKey) => {
    clearScrubTimer();
    setScrubbing(false);
    setScrubPreview(null);
    setWhatIf(NO_WHAT_IF);
    setChange(null);
    setLastEdit(null);
    setForm(exampleForm(form, key));
  };

  const fxRateObj = fx ?? FX_FALLBACK;
  const fxLabel = fxRateObj.stale
    ? fill(t.sources.bcbDate, { date: shortDate(fxRateObj.rate_date, lang) })
    : t.sources.bcbToday;

  const routeLabel = shortRouteLabel(activeForm.routeId, lang);
  const category = categoryById(activeForm.categoryId);
  const categoryLabel =
    lang === "es"
      ? (category?.es ?? activeForm.categoryId).split(" (")[0]
      : (category?.en ?? activeForm.categoryId);
  const productName = activeForm.productText || categoryLabel;
  const showJourney = activeForm.productText.trim().length > 0;
  const journeyKey = `${activeForm.routeId}-${activePlan.mode}-${showJourney ? "1" : "0"}`;

  const report: ReportJson | null =
    out && manifest
      ? buildReportJson({
          out,
          altOut,
          plan: activePlan,
          manifest,
          targetPct: activeForm.targetPct,
          productName,
          categoryLabel,
          driverLabels: t.drivers as Record<string, string>,
          lang,
          units: activeForm.units,
          salePriceBs: activeForm.saleMode,
          fobUnitUsd: activeForm.fobMode,
          fxPay: activeForm.fxPayMode,
        })
      : null;

  return {
    lang,
    setLang,
    t,
    form,
    formPlan,
    activeForm,
    activePlan,
    out,
    altOut,
    manifest,
    errors,
    whatIf,
    setWhatIf,
    change,
    fx,
    fxLabel,
    routeLabel,
    productName,
    hasProduct,
    saleMissing,
    categoryLabel,
    showJourney,
    journeyKey,
    report,
    onFormChange,
    onExample,
    beginScrub,
    endScrub,
  };
}
