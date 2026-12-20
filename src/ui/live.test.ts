import { describe, expect, it } from "vitest";

import { simulate } from "../engine";
import { exampleForm } from "./examples";
import { initialForm } from "./form";
import { strings } from "./i18n";
import { toSimInputs } from "./inputs";
import { changeLine, paybackSummary, winsOfTen } from "./live";
import { effectiveShippingMode } from "./form";
import { planFor } from "./plan";

const es = strings.es;

describe("demo examples (D3)", () => {
  it("'Ver un ejemplo' loads the real earbuds listing: 1.000 u, $us 2,25, sea, Bs 45", () => {
    const f = exampleForm(initialForm(), "earbuds");
    expect(f.units).toBe(1000);
    expect(f.fobMode).toBe(2.25);
    expect(f.saleMode).toBe(45);
    expect(f.capitalUsd).toBe(4000);
    expect(effectiveShippingMode(f)).toBe("consolidated");
    expect(f.productText).toMatch(/SHINECON/i);
  });

  it("earbuds arrival is after 31/12/2026, so the 0% benefit shows as expiring before arrival", () => {
    const f = exampleForm(initialForm(), "earbuds");
    const plan = planFor(f, "2026-12-20");
    expect(plan.mode).toBe("consolidated");
    expect(plan.arrivalIso).toBe("2027-02-03");
    expect(plan.benefit?.decree).toBe("DS 5518");
    expect(plan.benefitActive).toBe(false);
  });

  it("'Pedido chico (courier)' is 200 units by courier and arrives before the benefit ends", () => {
    const f = exampleForm(initialForm(), "courier");
    expect(f.units).toBe(200);
    expect(effectiveShippingMode(f)).toBe("courier");
    const plan = planFor(f, "2026-12-20");
    expect(plan.arrivalIso).toBe("2026-12-30");
    expect(plan.benefitActive).toBe(true);
  });

  it("honest headline: earbuds main case is 'si vence' (7/10) and renewal is the alternative (9/10)", () => {
    const f = exampleForm(initialForm(), "earbuds");
    const plan = planFor(f, "2026-12-20");
    // Expired before arrival: main simulation uses the category rate, not 0 %.
    expect(plan.gaRate).toBe(plan.nominalGaRate);
    const inputs = toSimInputs(f, plan);
    const main = simulate(inputs, { n: 10000, seed: 42 });
    const renewal = simulate({ ...inputs, gaRate: plan.benefit!.gaRate }, { n: 10000, seed: 42 });
    expect(winsOfTen(main)).toBe(7);
    expect(winsOfTen(renewal)).toBe(9);
  });

  it("active benefit still uses the 0 % rate in the main simulation", () => {
    const f = exampleForm(initialForm(), "courier");
    const plan = planFor(f, "2026-12-20");
    expect(plan.benefitActive).toBe(true);
    expect(plan.gaRate).toBe(0);
  });
});

describe("payback copy", () => {
  it("rounds to whole months and hides the second line at 1 in 10 or fewer", () => {
    const r = paybackSummary(
      { paybackMonths: { p10: 2, p50: 3.9, p90: 6 }, paybackNeverPct: 0.05 },
      "es",
      es,
    );
    expect(r.main).toBe("Recuperas tu plata en unos 4 meses");
    expect(r.never).toBeNull();
  });

  it("adds 'En n de cada 10 casos no la recuperas' only when more than 1 in 10 never recover", () => {
    const r = paybackSummary(
      { paybackMonths: { p10: 2, p50: 4, p90: 9 }, paybackNeverPct: 0.2 },
      "es",
      es,
    );
    expect(r.never).toBe("En 2 de cada 10 casos no la recuperas");
  });

  it("uses the never-recover line when the typical case never pays back", () => {
    const r = paybackSummary(
      { paybackMonths: { p10: null, p50: null, p90: null }, paybackNeverPct: 1 },
      "es",
      es,
    );
    expect(r.main).toBe("En el caso típico no recuperas tu plata");
    expect(r.never).toBe("En 10 de cada 10 casos no la recuperas");
  });
});

describe("one-line 'what changed'", () => {
  it("compares the previous verdict with the new one", () => {
    const line = changeLine(
      {
        prevWins: 5,
        wins: 7,
        edit: { field: "sale", direction: "up", valueLabel: "Bs 50" },
      },
      es,
    );
    expect(line).toBe("Subir el precio a Bs 50 te pasa de 5 a 7 de cada 10");
  });

  it("says you stay at the same odds when the verdict does not move", () => {
    const line = changeLine(
      {
        prevWins: 7,
        wins: 7,
        edit: { field: "route", direction: "same", valueLabel: "Arica" },
      },
      es,
    );
    expect(line).toBe("Con este cambio sigues en 7 de cada 10");
  });

  it("winsOfTen maps probLoss to wins out of 10", () => {
    expect(winsOfTen({ probLoss: 0.3 })).toBe(7);
    expect(winsOfTen({ probLoss: 0.29 })).toBe(7);
    expect(winsOfTen({ probLoss: 1 })).toBe(0);
  });
});
