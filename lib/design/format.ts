const trim = (n: number) => String(+n.toFixed(1));

/** 1.2 million, 45,000 */
export const longNumber = (n: number) => (n >= 1e6 ? `${trim(n / 1e6)} million` : n.toLocaleString("en"));
/** 1.2M, 45k, 1.2k, 45, 1.2 */
export function shortNumber(n: number) {
  if (n >= 1e6) return `${trim(n / 1e6)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (n >= 1e3) return `${trim(n / 1e3)}k`;
  return n >= 10 ? String(Math.round(n)) : trim(n);
}
export const time = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`);
/** Share of failed requests. */
export const failures = (v: number) => (v < 0.0005 ? "0%" : v < 0.1 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`);
export const loadOf = (v: number) => (v === Infinity ? "Down" : v > 9.99 ? "10×+" : `${Math.round(v * 100)}%`);
export const count = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
