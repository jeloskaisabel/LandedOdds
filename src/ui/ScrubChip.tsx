import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export interface ScrubChipProps {
  value: number;
  /** Formatted value shown on screen. */
  display: string;
  step: number;
  min?: number;
  max?: number;
  decimals?: number;
  ariaLabel: string;
  /** phase "scrub" fires while dragging; "commit" fires on release, arrows or typing. */
  onValueChange: (value: number, phase: "scrub" | "commit") => void;
  onScrubStart?: () => void;
  onScrubEnd?: () => void;
  /** Empty + highlighted chip asking for a missing value (e.g. the sale price). */
  missing?: boolean;
  className?: string;
}

function clamp(v: number, min = -Infinity, max = Infinity): number {
  return Math.min(max, Math.max(min, v));
}

function roundTo(v: number, decimals: number): number {
  const p = 10 ** decimals;
  return Math.round(v * p) / p;
}

function parseDraft(raw: string): number | null {
  const clean = raw.trim().replace(",", ".");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

/**
 * An underlined value in the editable sentence. Drag left/right to scrub,
 * tap to type, or use arrow keys to adjust. Enter starts typing.
 */
export function ScrubChip({
  value,
  display,
  step,
  min,
  max,
  decimals = 2,
  ariaLabel,
  onValueChange,
  onScrubStart,
  onScrubEnd,
  missing = false,
  className,
}: ScrubChipProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const drag = useRef<{
    startX: number;
    startValue: number;
    moved: boolean;
    lastValue: number;
  } | null>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const normalizeValue = (raw: number) => roundTo(clamp(raw, min, max), decimals);

  const commit = (raw: number) => {
    const next = normalizeValue(raw);
    onValueChange(next, "commit");
  };

  const startEditing = () => {
    setDraft(missing ? "" : String(value));
    setEditing(true);
  };

  const finishEditing = (save: boolean) => {
    if (save) {
      const parsed = parseDraft(draft);
      if (parsed !== null) commit(parsed);
    }
    setEditing(false);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (editing || missing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startValue: value, moved: false, lastValue: value };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) < 4) return;
    if (!d.moved) {
      d.moved = true;
      onScrubStart?.();
    }
    const steps = Math.round(dx / 8);
    const next = normalizeValue(d.startValue + steps * step);
    if (next !== d.lastValue) {
      d.lastValue = next;
      onValueChange(next, "scrub");
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!d) return;
    if (d.moved) {
      onScrubEnd?.();
    } else if (!cancelled) {
      startEditing();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const mult = e.shiftKey ? 10 : 1;
    if (missing) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        startEditing();
      }
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      commit(value - step * mult);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      commit(value + step * mult);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      startEditing();
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        value={draft}
        placeholder={missing ? "Bs" : undefined}
        aria-label={ariaLabel}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finishEditing(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setEditing(false);
          }
        }}
        className="inline-block w-24 rounded-sm border border-primary bg-card px-1.5 py-0.5 text-right font-mono text-[length:inherit] font-semibold tabular-nums text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endPointer(e, false)}
      onPointerCancel={(e) => endPointer(e, true)}
      onClick={missing ? startEditing : undefined}
      onKeyDown={onKeyDown}
      className={cn(
        "inline-flex touch-none select-none items-center rounded-sm px-0.5 font-mono font-semibold tabular-nums text-foreground",
        "underline decoration-primary/70 decoration-2 underline-offset-4 transition-colors duration-150 hover:bg-(--mark) hover:decoration-primary",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        missing
          ? "cursor-pointer bg-(--mark) text-mark-foreground decoration-warning-text underline-offset-4"
          : "cursor-ew-resize",
        className,
      )}
    >
      {display}
    </button>
  );
}
