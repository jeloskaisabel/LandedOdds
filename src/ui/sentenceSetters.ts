import { bs, num, usd } from "./format";
import { withAutoFob, withAutoSale, type FormState } from "./form";
import type { Lang } from "./i18n";
import type { LastEdit } from "./live";

export type Phase = "scrub" | "commit";
export type ChangeForm = (next: FormState, meta: LastEdit | null, phase?: Phase) => void;

function direction(next: number, prev: number): "up" | "down" | "same" {
  return next > prev ? "up" : next < prev ? "down" : "same";
}

/** Chip change handlers for the editable order sentence. */
export function makeSentenceSetters(form: FormState, onFormChange: ChangeForm, lang: Lang) {
  return {
    setUnits(v: number, phase: Phase) {
      onFormChange(
        { ...form, units: Math.max(1, Math.round(v)) },
        { field: "units", direction: direction(v, form.units), valueLabel: num(v, lang, 0) },
        phase,
      );
    },
    setFob(v: number, phase: Phase) {
      onFormChange(
        { ...withAutoFob(form, Math.max(0.01, v)), fobSource: "assumption" },
        { field: "fob", direction: direction(v, form.fobMode), valueLabel: usd(v, lang, 2) },
        phase,
      );
    },
    setSale(v: number, phase: Phase) {
      onFormChange(
        { ...withAutoSale(form, Math.max(0, v)), saleFromText: false },
        { field: "sale", direction: direction(v, form.saleMode), valueLabel: bs(v, lang, 0) },
        phase,
      );
    },
    setCapital(v: number, phase: Phase) {
      onFormChange(
        { ...form, capitalUsd: Math.max(0, v) },
        { field: "capital", direction: direction(v, form.capitalUsd), valueLabel: usd(v, lang, 0) },
        phase,
      );
    },
  };
}
