import type { Tri } from "./types.js";

/** Mulberry32: small, fast, deterministic PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isTri(v: unknown): v is Tri {
  return typeof v === "object" && v !== null && "min" in v && "mode" in v && "max" in v;
}

/** Sample a triangular distribution via inverse CDF. Degenerate ranges return the value. */
export function triangular(t: Tri, u: number): number {
  const min = Math.min(t.min, t.max);
  const max = Math.max(t.min, t.max);
  if (max === min) return min;
  const mode = Math.min(Math.max(t.mode, min), max);
  if (mode === min) return min + Math.sqrt(u) * (max - min);
  if (mode === max) return max - Math.sqrt(1 - u) * (max - min);
  const c = (mode - min) / (max - min);
  if (u < c) return min + Math.sqrt(u * (max - min) * (mode - min));
  return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
}
