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

/** Money in US dollars, the way Bolivian importers write it: "$us 1.234". */
export function usd(v: number | null | undefined, lang: Lang, digits = 0): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return `${lang === "es" ? "$us" : "$"} ${num(v, lang, digits)}`;
}

/** Money in bolivianos. */
export function bs(v: number | null | undefined, lang: Lang, digits = 0): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return `Bs ${num(v, lang, digits)}`;
}

/** Margin points with an explicit sign, e.g. "+18,3 pts" / "−4,1 pts". */
export function pts(v: number | null | undefined, lang: Lang, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  const body = num(Math.abs(v), lang, digits);
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}${body} pts`;
}

/** Exchange rate with two decimals: "11,74" / "11.74". */
export function fxRate(v: number | null | undefined, lang: Lang): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return new Intl.NumberFormat(lang === "es" ? "es-BO" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v);
}

/** ISO date "2026-12-20" → "20/12/2026" (ES) / "12/20/2026" (EN). */
export function shortDate(iso: string, lang: Lang): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const [, y, mo, d] = m;
  return lang === "es" ? `${d}/${mo}/${y}` : `${mo}/${d}/${y}`;
}

/** "2027-02-03" → "3 de febrero de 2027" / "February 3, 2027". */
export function dateLong(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  return new Intl.DateTimeFormat(lang === "es" ? "es-BO" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}
