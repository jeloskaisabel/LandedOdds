import type { Lang } from "./i18n";

export function pct(v: number | null | undefined, lang: Lang, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return new Intl.NumberFormat(lang === "es" ? "es-BO" : "en-US", {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v);
}

export function num(v: number | null | undefined, lang: Lang, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return new Intl.NumberFormat(lang === "es" ? "es-BO" : "en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(v);
}

export function months(v: number | null, lang: Lang): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return num(Math.round(v * 10) / 10, lang, 1);
}
