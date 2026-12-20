import type { SimOutputs } from "../engine";
import { fill, type Lang, type Strings } from "./i18n";
import { num } from "./format";

export type EditField = "units" | "fob" | "sale" | "capital" | "route" | "product" | "other";
export type EditDirection = "up" | "down" | "same";

export interface LastEdit {
  field: EditField;
  direction: EditDirection;
  valueLabel: string;
}

export interface ChangeInfo {
  prevWins: number;
  wins: number;
  edit: LastEdit;
}

/** Engine probability of profit expressed as "wins out of 10". */
export function winsOfTen(out: Pick<SimOutputs, "probLoss">): number {
  return Math.round((1 - out.probLoss) * 10);
}

/**
 * Payback copy from engine numbers: "Recuperas tu plata en unos 4 meses".
 * The second line only appears when more than 1 in 10 cases never recover.
 */
export function paybackSummary(
  out: Pick<SimOutputs, "paybackMonths" | "paybackNeverPct">,
  lang: Lang,
  strings: Strings,
): { main: string; never: string | null } {
  const t = strings.results;
  const p50 = out.paybackMonths.p50;
  const main =
    p50 === null
      ? t.paybackNever
      : fill(t.payback, { n: num(Math.round(p50), lang, 0) });
  const neverN = Math.round(out.paybackNeverPct * 10);
  const never =
    out.paybackNeverPct > 0.1 && neverN > 1 ? fill(t.neverPct, { n: neverN }) : null;
  return { main, never };
}

/** One-line "what changed" comparing the previous verdict with the new one. */
export function changeLine(change: ChangeInfo, strings: Strings): string {
  const t = strings.change;
  const what = t.what as Record<string, string>;
  const dirKey =
    change.edit.direction === "up"
      ? "Up"
      : change.edit.direction === "down"
        ? "Down"
        : "";
  const template =
    what[`${change.edit.field}${dirKey}`] ??
    what[change.edit.field] ??
    what.other;
  const whatText = fill(template, { v: change.edit.valueLabel });
  const line =
    change.wins > change.prevWins
      ? t.up
      : change.wins < change.prevWins
        ? t.down
        : t.same;
  return fill(line, {
    what: whatText,
    prev: change.prevWins,
    now: change.wins,
  });
}
