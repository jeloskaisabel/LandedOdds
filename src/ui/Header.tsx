import { Button } from "@/components/ui/button";
import type { FxRate } from "./fx";
import { FxChip } from "./FxChip";
import type { Lang, Strings } from "./i18n";

function LogoMark() {
  return (
    <svg viewBox="0 0 24 16" className="h-4 w-6 text-primary" aria-hidden focusable="false">
      <rect x="0.75" y="0.75" width="22.5" height="14.5" rx="1" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" />
      {[4, 8, 12, 16, 20].map((x) => (
        <line key={x} x1={x} y1="2.5" x2={x} y2="13.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.55" />
      ))}
    </svg>
  );
}

/** Slim 56 px sticky header: logo · live BCB dollar chip · ES/EN. */
export function Header({
  lang,
  setLang,
  strings,
  fx,
}: {
  lang: Lang;
  setLang: (lang: Lang) => void;
  strings: Strings;
  fx: FxRate | null;
}) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-border bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 lg:px-10">
        <a
          href="#top"
          className="flex items-center gap-2 rounded-sm font-bold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <LogoMark />
          <span className="text-base sm:text-lg">{strings.appTitle}</span>
        </a>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <FxChip lang={lang} strings={strings} fx={fx} />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLang(lang === "es" ? "en" : "es")}
            aria-label={strings.langToggle}
          >
            {strings.langToggle}
          </Button>
        </div>
      </div>
    </header>
  );
}
