import type { Category } from "../data";
import { ROUTES, routeById, routeTransport, type Route } from "../data/routes";
import { fill, type Lang, type Strings } from "./i18n";
import type { FormState } from "./form";

/** The 3-option route picker that opens under the sentence's route chip. */
export function RouteOptions({
  form,
  cat,
  onSelect,
  strings,
  lang,
}: {
  form: FormState;
  cat: Category;
  onSelect: (routeId: string) => void;
  strings: Strings;
  lang: Lang;
}) {
  const q5 = strings.form.q5;
  const route = routeById(form.routeId);
  const rt = routeTransport(cat, route);
  return (
    <fieldset className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-border bg-card/60 p-3">
      <legend className="px-1 text-xs font-medium text-foreground">
        {strings.sentence.routeOptions}
      </legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {ROUTES.map((r: Route) => {
          const selected = r.id === form.routeId;
          return (
            <button
              key={r.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(r.id)}
              className={`flex flex-col items-start gap-0.5 rounded-[var(--radius-md)] border p-2.5 text-left text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                selected
                  ? "border-primary bg-card shadow-(--pill-edge)"
                  : "border-border bg-card/60 hover:bg-card"
              }`}
            >
              <span className="font-medium text-foreground">{r.label[lang]}</span>
              {r.roadKmToLaPaz !== null ? (
                <span className="font-mono text-[0.625rem] text-muted-foreground">
                  {fill(q5.routeKm, { km: r.roadKmToLaPaz })}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="text-xs leading-snug text-muted-foreground">
        {fill(rt.container ? q5.routeContainer : q5.routeConsolidated, {
          max: route.delayDays.max,
          perDay: rt.perDayUsd,
          free: rt.freeDays,
        })}
      </p>
      <p className="text-xs text-muted-foreground">{q5.routeHint}</p>
    </fieldset>
  );
}
