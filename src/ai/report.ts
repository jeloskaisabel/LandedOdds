import { verdictTone as toneFor, type SimOutputs } from "../engine/index.js";
import type { Plan } from "../ui/plan.js";
import type { Manifest } from "../ui/manifest.js";
import { SHIPPING } from "../data/index.js";
import type { ReportJson } from "./guard.js";

/** "2027-01-29" → "29 de enero de 2027" / "January 29, 2027". */
export function longDate(iso: string, lang: "es" | "en"): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  return new Intl.DateTimeFormat(lang === "es" ? "es-BO" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

/** The JSON the model and the template report may talk about — built from engine outputs only. */
export function buildReportJson(args: {
  out: SimOutputs;
  altOut: SimOutputs | null;
  plan: Plan;
  manifest: Manifest;
  targetPct: number;
  productName: string;
  categoryLabel: string;
  driverLabels: Record<string, string>;
  lang: "es" | "en";
  units: number;
  salePriceBs: number;
  fobUnitUsd: number;
  fxPay: number;
}): ReportJson {
  const { out, plan, manifest, lang } = args;
  const winShare = 1 - out.probLoss;
  const winsOfTen = Math.round(winShare * 10);
  return {
    lang,
    verdict: toneFor(winsOfTen, out.realMargin.p50),
    winsOfTen,
    lossesOfTen: Math.round(out.probLoss * 10),
    probLoss: out.probLoss,
    probTarget: out.probTarget,
    targetMarginPct: args.targetPct / 100,
    naiveMarginPct: out.naiveMarginPct,
    realMargin: out.realMargin,
    paybackMonths: out.paybackMonths,
    paybackNeverPct: out.paybackNeverPct,
    topDrivers: out.drivers.map((d) => ({
      label: args.driverLabels[d.factor] ?? d.factor,
      spearman: d.spearman,
    })),
    product: args.productName,
    category: args.categoryLabel,
    gaRatePct: Math.round((plan.benefitActive ? plan.gaRate : plan.nominalGaRate) * 100),
    gaDecree: plan.benefit?.decree,
    benefitActive: plan.benefit ? plan.benefitActive : undefined,
    benefitExpires: plan.benefit && !plan.benefitActive ? true : undefined,
    arrivalIso: plan.benefit ? plan.arrivalIso : undefined,
    benefitValidUntil: plan.benefit ? plan.benefit.validUntil : undefined,
    arrivalDate: plan.benefit ? longDate(plan.arrivalIso, lang) : undefined,
    benefitValidUntilDate: plan.benefit ? longDate(plan.benefit.validUntil, lang) : undefined,
    shippingMode: lang === "es" ? SHIPPING.modes[plan.mode].es : SHIPPING.modes[plan.mode].en,
    courierOk: plan.mode === "courier" ? plan.courierOk : undefined,
    courierCapUsd: plan.mode === "courier" ? 4000 : undefined,
    landedUsd: manifest.landedUsd,
    landedBs: manifest.landedBs,
    units: args.units,
    salePriceBs: args.salePriceBs,
    fobUnitUsd: args.fobUnitUsd,
    fxPay: args.fxPay,
    // Main `out` is the "si vence" case when the benefit expires before arrival.
    expiredWinsOfTen: plan.benefit && !plan.benefitActive ? winsOfTen : undefined,
  };
}
