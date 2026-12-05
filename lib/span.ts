import type { Span } from "./types";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Finds `needle` inside `text`, ignoring case, extra whitespace and
 * curly-vs-straight quotes. Returns the [start, end) span in the ORIGINAL text,
 * or null if it is not there.
 */
export function findSpan(text: string, needle: string, wholeWord = false): Span | null {
  const q = needle.trim().replace(/^["\u201C\u201D'\u2018\u2019]+|["\u201C\u201D'\u2018\u2019]+$/g, "").trim();
  if (q.length < 3) return null;
  const parts = q
    .split(/\s+/)
    .map((t) => esc(t).replace(/['\u2018\u2019]/g, "['\u2018\u2019]").replace(/["\u201C\u201D]/g, '["\u201C\u201D]'));
  let pattern = parts.join("\\s+");
  if (wholeWord) pattern = `(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`;
  try {
    const m = new RegExp(pattern, "iu").exec(text);
    return m ? [m.index, m.index + m[0].length] : null;
  } catch {
    return null;
  }
}
