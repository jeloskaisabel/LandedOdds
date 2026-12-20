import { useEffect, useRef, useState } from "react";

const GLYPHS = "0123456789/";
/** DESIGN.md: the hero number flaps into place in at most 900 ms. */
const DURATION_MS = 900;

/**
 * A departure-board number. Each character sits in its own flap cell and
 * cycles through glyphs before settling, left to right, once per value
 * change. Falls back to the plain string under prefers-reduced-motion.
 */
export function SplitFlapText({
  text,
  cellClassName,
  className,
}: {
  text: string;
  cellClassName?: string;
  className?: string;
}) {
  const [shown, setShown] = useState(text);
  const raf = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    const chars = text.split("");
    const last = Math.max(chars.length - 1, 1);
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const t = (now - start) / DURATION_MS;
      if (t >= 1) {
        setShown(text);
        return;
      }
      setShown(
        chars
          .map((c, i) => {
            const settleAt = 0.5 + 0.45 * (i / last);
            if (t >= settleAt) return c;
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
          .join(""),
      );
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [text]);

  return (
    <span className={className} aria-label={text} role="text">
      {shown.split("").map((c, i) => (
        <span
          key={i}
          aria-hidden
          className={`flap-cell inline-grid place-items-center ${cellClassName ?? ""}`}
        >
          {c}
        </span>
      ))}
    </span>
  );
}
