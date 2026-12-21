import type { VerdictTone } from "../engine";
import { fill, type Strings } from "./i18n";
import { prefersReducedMotion } from "./motion";

const toneBg: Record<VerdictTone, string> = {
  ok: "bg-success text-success-foreground",
  risky: "bg-warning text-warning-foreground",
  no: "bg-destructive text-destructive-foreground",
};

/** Mobile 375 px sticky bottom bar: verdict summary in the verdict colour + jump to the detail section. */
export function MobileVerdictBar({
  wins,
  tone,
  strings,
}: {
  wins: number;
  tone: VerdictTone;
  strings: Strings;
}) {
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
        className={`flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${toneBg[tone]}`}
      >
        {fill(strings.results.mobileBar, { n: wins })}
      </button>
    </div>
  );
}
