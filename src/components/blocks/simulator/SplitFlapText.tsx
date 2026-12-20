/**
 * A departure-board number. Each character sits in its own flap cell and
 * tilts into place once per value change. The text itself never shows a
 * placeholder or intermediate glyph, so "7/10" is always a valid value.
 * Under prefers-reduced-motion the CSS animation is disabled.
 */
export function SplitFlapText({
  text,
  cellClassName,
  className,
}: {
  text: string;
  cellClassName?: string;
  className?: string;
  /** Kept for callers; animation now tilts every cell without changing glyphs. */
  flipIndices?: number[];
  /** Kept for callers; placeholder glyphs are never shown. */
  glyphs?: string;
}) {
  return (
    <span key={text} className={className} aria-label={text} role="text">
      {text.split("").map((c, i) => (
        <span
          key={`${text}-${i}`}
          aria-hidden
          className={`flap-cell flap-flip inline-grid place-items-center ${cellClassName ?? ""}`}
          style={{ animationDelay: `${i * 55}ms` }}
        >
          {c}
        </span>
      ))}
    </span>
  );
}
