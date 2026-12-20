import { useEffect, useRef, useState } from "react";
import { Package, Search, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ALIBABA_DEBOUNCE_MS,
  ALIBABA_MIN_QUERY,
  AlibabaError,
  priceRange,
  searchAlibaba,
  type AlibabaCard,
  type AlibabaErrorKind,
} from "./alibaba";
import { num, usd } from "./format";
import { fill, type Lang, type Strings } from "./i18n";

type Status = "idle" | "loading" | "done" | "error";

function normalize(q: string): string {
  return q.trim().replace(/\s+/g, " ").toLowerCase();
}

function PriceLine({ card, lang, t }: { card: AlibabaCard; lang: Lang; t: Strings["alibaba"] }) {
  const range = priceRange(card);
  if (!range) {
    return <span className="font-mono text-xs text-muted-foreground">{t.priceUnknown}</span>;
  }
  const text =
    range.min === range.max
      ? `${usd(range.min, lang, 2)} ${t.perUnit}`
      : `${usd(range.min, lang, 2)} – ${num(range.max, lang, 2)} ${t.perUnit}`;
  return <span className="font-mono text-xs font-medium tabular-nums text-foreground">{text}</span>;
}

function ResultCard({
  card,
  lang,
  t,
  onPick,
}: {
  card: AlibabaCard;
  lang: Lang;
  t: Strings["alibaba"];
  onPick: (card: AlibabaCard) => void;
}) {
  const sup = card.supplier;
  const supParts = [
    sup.name || t.supplierUnknown,
    sup.country,
    sup.years > 0 ? fill(t.years, { n: sup.years }) : "",
  ].filter(Boolean);
  return (
    <button
      type="button"
      onClick={() => onPick(card)}
      aria-label={`${t.pick}: ${card.title}`}
      className="flex w-full items-start gap-3 rounded-[var(--radius-md)] border border-border bg-card p-2.5 text-left transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {card.image ? (
        <img
          src={card.image}
          alt={fill(t.imageAlt, { title: card.title })}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-14 shrink-0 rounded-[var(--radius-sm)] border border-border bg-(--field) object-cover"
          onError={(e) => {
            e.currentTarget.style.visibility = "hidden";
          }}
        />
      ) : (
        <span className="flex size-14 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-(--field)">
          <Package className="size-5 text-muted-foreground" aria-hidden />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
          {card.title}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <PriceLine card={card} lang={lang} t={t} />
          <span className="font-mono text-[0.6875rem] text-muted-foreground">
            {card.minimum_order > 0
              ? fill(t.moq, { n: card.minimum_order }) + (card.unit ? ` · ${card.unit}` : "")
              : t.moqUnknown}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.6875rem] text-muted-foreground">
          <span>{supParts.join(" · ")}</span>
          {sup.verified ? (
            <span className="inline-flex items-center gap-0.5 font-mono uppercase tracking-wide text-success-text">
              <ShieldCheck className="size-3" aria-hidden />
              {t.verified}
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
}

/**
 * Alibaba product search under the product box: debounced auto-search (600 ms,
 * min 3 chars) plus an explicit "Search" button, 5 cards, and picking one
 * hands the card to the form. Errors never block the manual flow.
 */
export function ProductSearch({
  query,
  autoQuery = query,
  lang,
  strings,
  onPick,
}: {
  query: string;
  /** Only user-typed text auto-searches; examples and AI fills do not. */
  autoQuery?: string | null;
  lang: Lang;
  strings: Strings;
  onPick: (card: AlibabaCard) => void;
}) {
  const t = strings.alibaba;
  const [status, setStatus] = useState<Status>("idle");
  const [cards, setCards] = useState<AlibabaCard[]>([]);
  const [errorKind, setErrorKind] = useState<AlibabaErrorKind | null>(null);
  const [offline, setOffline] = useState(false);
  const [picked, setPicked] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const suppressedRef = useRef<string | null>(null);

  const runSearch = async (raw: string) => {
    const q = raw.trim();
    if (q.length < ALIBABA_MIN_QUERY) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;
    setStatus("loading");
    setErrorKind(null);
    setPicked(false);
    try {
      const res = await searchAlibaba(q, { signal: controller.signal });
      if (seq !== seqRef.current) return;
      setCards(res.cards);
      setOffline(res.offline);
      setStatus("done");
    } catch (err) {
      if (seq !== seqRef.current) return;
      if (err instanceof AlibabaError && err.kind === "aborted") return;
      setCards([]);
      setErrorKind(err instanceof AlibabaError ? err.kind : "http");
      setStatus("error");
    }
  };

  useEffect(() => {
    const q = (autoQuery ?? "").trim();
    if (q.length < ALIBABA_MIN_QUERY) {
      abortRef.current?.abort();
      setStatus("idle");
      setCards([]);
      setErrorKind(null);
      setPicked(false);
      return;
    }
    if (suppressedRef.current !== null && normalize(q) === suppressedRef.current) return;
    suppressedRef.current = null;
    const timer = globalThis.setTimeout(() => {
      void runSearch(q);
    }, ALIBABA_DEBOUNCE_MS);
    return () => globalThis.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoQuery]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const handlePick = (card: AlibabaCard) => {
    suppressedRef.current = normalize(card.title);
    abortRef.current?.abort();
    seqRef.current++;
    setStatus("idle");
    setCards([]);
    setErrorKind(null);
    setPicked(true);
    onPick(card);
  };

  const manualSearch = () => {
    suppressedRef.current = null;
    setPicked(false);
    void runSearch(query);
  };

  const shortQuery = query.trim().length > 0 && query.trim().length < ALIBABA_MIN_QUERY;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={manualSearch}
          disabled={query.trim().length < ALIBABA_MIN_QUERY || status === "loading"}
        >
          <Search className="size-3.5" aria-hidden />
          {status === "loading" ? t.searching : t.search}
        </Button>
        {shortQuery ? <span className="text-xs text-muted-foreground">{t.hint}</span> : null}
        {status === "done" && cards.length > 0 ? (
          <span className="font-mono text-[0.6875rem] uppercase tracking-wide text-muted-foreground">
            {t.source} · {cards.length}
          </span>
        ) : null}
      </div>

      {status === "loading" ? (
        <div className="flex flex-col gap-2" aria-hidden>
          {[0, 1].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-[var(--radius-md)] border border-border bg-(--field)" />
          ))}
        </div>
      ) : null}

      {picked ? (
        <p role="status" className="rounded-[var(--radius-md)] bg-(--field) px-3 py-2 text-xs text-foreground">
          {t.picked}
        </p>
      ) : null}

      {status === "error" ? (
        <p role="alert" className="text-xs font-medium text-destructive-text">
          {errorKind === "rate" ? t.rateLimited : t.error}
        </p>
      ) : null}

      {status === "done" && cards.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t.empty}</p>
      ) : null}

      {status === "done" && offline && cards.length > 0 ? (
        <p className="text-xs text-muted-foreground">{t.offlineNote}</p>
      ) : null}

      {cards.length > 0 ? (
        <ul aria-label={t.resultsLabel} className="flex flex-col gap-2">
          {cards.map((card, i) => (
            <li key={`${card.title}-${i}`}>
              <ResultCard card={card} lang={lang} t={t} onPick={handlePick} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
