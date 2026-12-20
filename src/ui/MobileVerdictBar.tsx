import { fill, type Strings } from "./i18n";
import { prefersReducedMotion } from "./motion";

/** Mobile 375 px sticky bottom bar: verdict summary + jump to the detail section. */
export function MobileVerdictBar({ wins, strings }: { wins: number; strings: Strings }) {
  const jump = () => {
    const el = document.getElementById("detail");
    el?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  };
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-4 py-2 backdrop-blur-md lg:hidden">
      <button
        type="button"
        onClick={jump}
        className="flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {fill(strings.results.mobileBar, { n: wins })}
      </button>
    </div>
  );
}
