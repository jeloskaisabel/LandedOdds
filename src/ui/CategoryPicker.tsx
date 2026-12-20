import {
  Factory,
  Headphones,
  Package,
  Puzzle,
  Shirt,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { CATEGORIES, type Category } from "../data";
import { applyCategory, type FormState } from "./form";
import { fill, type Lang, type Strings } from "./i18n";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  electronics_small: Headphones,
  toys: Puzzle,
  tools_hardware: Wrench,
  apparel: Shirt,
  machinery: Factory,
  raw_materials: Package,
};

/** Category cards: always visible so the flow works with the AI offline. */
export function CategoryPicker({
  form,
  onFormChange,
  strings,
  lang,
}: {
  form: FormState;
  onFormChange: (next: FormState, meta: null, phase?: "scrub" | "commit") => void;
  strings: Strings;
  lang: Lang;
}) {
  const t = strings.form.q1;
  const pick = (c: Category) => onFormChange(applyCategory(form, c), null);
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium text-foreground">{t.categoryLabel}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {CATEGORIES.map((c) => {
          const Icon = CATEGORY_ICONS[c.id] ?? Package;
          const selected = c.id === form.categoryId;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={selected}
              onClick={() => pick(c)}
              className={`flex flex-col items-start gap-1.5 rounded-[var(--radius-md)] border p-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                selected
                  ? "border-primary bg-card shadow-(--pill-edge)"
                  : "border-border bg-card/60 hover:bg-card"
              }`}
            >
              <Icon
                className={`size-4 ${selected ? "text-primary-text" : "text-muted-foreground"}`}
                aria-hidden
              />
              <span className="text-xs font-medium leading-snug text-foreground">
                {(lang === "es" ? c.es : c.en).split(" (")[0]}
              </span>
              <span className="font-mono text-[0.625rem] text-muted-foreground">
                {fill(t.categoryDuty, {
                  min: Math.round(c.gaRange[0] * 100),
                  max: Math.round(c.gaRange[1] * 100),
                })}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{t.categoryHint}</p>
    </fieldset>
  );
}
