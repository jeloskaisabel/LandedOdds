import fs from "node:fs";
import path from "node:path";

import {
  addDaysIso,
  benefitActiveAt,
  shippingModeForFob,
  simulate,
  type SimInputs,
} from "../src/engine/index.js";
import {
  SHIPPING,
  categoryById,
  fxData,
  type Category,
  type ShippingMode,
} from "../src/data/index.js";

interface Tri {
  min: number;
  mode: number;
  max: number;
}

interface SampleProduct {
  id: number;
  name: string;
  category: string;
  units: number;
  fobUsd: Tri;
  salePriceBs: Tri;
  salesPerMonth: number;
  verified: boolean;
  sources: unknown[];
}

const ROOT = path.resolve(import.meta.dirname, "..");
const products = (
  JSON.parse(fs.readFileSync(path.join(ROOT, "data/sample-products.json"), "utf8")) as {
    products: SampleProduct[];
  }
).products;

const CATEGORY_ALIAS: Record<string, string> = {
  tools: "tools_hardware",
};

const RISK_PRESSURE: Record<Category["contrabandRisk"], number> = {
  low: 0.02,
  medium: 0.05,
  high: 0.1,
};

const DRIVER_LABEL: Record<string, string> = {
  salePriceBs: "precio de venta",
  unitsPerMonth: "ventas por mes",
  fxPay: "dólar al pagar",
  freightUsd: "flete",
  fobUnitUsd: "precio en China",
  gaRate: "arancel",
  feesPctOfFob: "trámites",
  contrabandPressure: "competencia informal",
};

const todayIso = new Date().toISOString().slice(0, 10);

function inputsFor(p: SampleProduct): { inputs: SimInputs; mode: ShippingMode; benefitActive: boolean } {
  const categoryId = CATEGORY_ALIAS[p.category] ?? p.category;
  const cat = categoryById(categoryId);
  if (!cat) throw new Error(`Unknown category ${p.category} on product ${p.id}`);
  const fobTotal = p.units * p.fobUsd.mode;
  const mode = shippingModeForFob(fobTotal, SHIPPING.thresholds);
  const spec = SHIPPING.modes[mode];
  const arrivalIso = addDaysIso(todayIso, spec.transitDays);
  const benefitActive = cat.gaBenefit ? benefitActiveAt(cat.gaBenefit.validUntil, arrivalIso) : false;
  const nominalGa = (cat.gaRange[0] + cat.gaRange[1]) / 2;
  const gaRate = benefitActive && cat.gaBenefit ? cat.gaBenefit.gaRate : nominalGa;
  const freight = spec.freightUsdRange ?? cat.freightUsdRange;
  const inputs: SimInputs = {
    fobUnitUsd: p.fobUsd,
    qty: p.units,
    freightUsd: { min: freight[0], mode: freight[1], max: freight[2] },
    gaRate,
    feesPctOfFob: {
      min: spec.feesPctOfFobRange[0],
      mode: spec.feesPctOfFobMode,
      max: spec.feesPctOfFobRange[1],
    },
    internalTransportUsd: cat.internalTransportUsd,
    fxToday: fxData.official,
    fxPay: fxData.suggestedScenario,
    salePriceBs: p.salePriceBs,
    salePriceLikelyBs: p.salePriceBs.mode,
    unitsPerMonth: p.salesPerMonth,
    contrabandPressure: RISK_PRESSURE[cat.contrabandRisk],
    targetMarginPct: 0.3,
  };
  return { inputs, mode, benefitActive };
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const rows = products.map((p) => {
  const { inputs, mode, benefitActive } = inputsFor(p);
  const out = simulate(inputs, { n: 10000, seed: 42 });
  return { p, out, mode, benefitActive };
});

type Row = (typeof rows)[number];

function printTable(list: Row[]) {
  console.log("| # | Producto | Categoría | Envío | Naive | Real p50 | Brecha | P(pérdida) | Pago p50 | Factor #1 | Verif. |");
  console.log("|---|---|---|---|---:|---:|---:|---:|---:|---|---|");
  for (const { p, out, mode } of list) {
    const gap = out.naiveMarginPct - out.realMargin.p50;
    const payback = out.paybackMonths.p50 === null ? "nunca" : `${out.paybackMonths.p50.toFixed(1)} m`;
    const driver = out.drivers[0]?.factor ?? "—";
    console.log(
      `| ${p.id} | ${p.name} | ${p.category} | ${mode} | ${pct(out.naiveMarginPct)} | ${pct(out.realMargin.p50)} | ${(gap * 100).toFixed(1)} pts | ${pct(out.probLoss)} | ${payback} | ${DRIVER_LABEL[driver] ?? driver} | ${p.verified ? "sí" : "ilustrativo"} |`,
    );
  }
}

function summary(list: Row[], label: string) {
  const n = list.length;
  const avg = (f: (r: Row) => number) => list.reduce((s, r) => s + f(r), 0) / n;
  const avgNaive = avg((r) => r.out.naiveMarginPct);
  const avgReal = avg((r) => r.out.realMargin.p50);
  const risky = list.filter((r) => r.out.probLoss > 0.3).length;
  const driverCounts = new Map<string, number>();
  for (const r of list) {
    const d = r.out.drivers[0]?.factor ?? "—";
    driverCounts.set(d, (driverCounts.get(d) ?? 0) + 1);
  }
  const topDriver = [...driverCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  console.log(
    `${label} (${n} productos): margen ingenuo promedio ${pct(avgNaive)} vs. margen real típico (p50) promedio ${pct(avgReal)} — sobreestimación promedio de ${((avgNaive - avgReal) * 100).toFixed(1)} puntos porcentuales. ${risky} de ${n} tienen más de 3 de 10 casos de pérdida (>30%). Factor #1 más común: «${DRIVER_LABEL[topDriver[0]] ?? topDriver[0]}» (${topDriver[1]} de ${n}).`,
  );
}

const verifiedRows = rows.filter((r) => r.p.verified);
const illustrativeRows = rows.filter((r) => !r.p.verified);

console.log(`## Precios verificados (${verifiedRows.length} productos, consultados el 20/12/2026)\n`);
printTable(verifiedRows);
console.log("");
summary(verifiedRows, "Titular — solo verificados");

console.log(`\n## Escenario ilustrativo (${illustrativeRows.length} productos)\n`);
printTable(illustrativeRows);
console.log("");
summary(illustrativeRows, "Escenario ilustrativo — no titular");
