import type { ModelOutput } from "./schema";
import type { AnalysisResult, Requirement } from "./types";
import { findSpan } from "./span";

const ORDER = { high: 0, medium: 1, low: 2 } as const;

/**
 * Server-side firewall. Nothing the model says is trusted:
 * - a quote is kept only if it really appears in the client's text
 * - a "confirmed" item with no real quote is moved to "unclear"
 * - missing items never carry a quote
 */
export function verify(text: string, out: ModelOutput, provider: string): AnalysisResult {
  const base = {
    source_text: text,
    provider,
    check: { quotes_total: 0, quotes_verified: 0, downgraded: 0 },
  };
  if (!out.is_project_request) {
    return {
      ...base,
      is_project_request: false,
      project_summary: out.project_summary,
      requirements: [],
      deliverables: [],
      client_questions: [],
      vague_spans: [],
    };
  }

  let total = 0;
  let verified = 0;
  let downgraded = 0;

  const requirements: Requirement[] = out.requirements
    .filter((r) => r.requirement.trim())
    .map((r): Requirement => {
      if (r.status === "missing") return { ...r, original_quote: "", span: null };
      total++;
      const span = findSpan(text, r.original_quote);
      if (span) {
        verified++;
        return { ...r, original_quote: text.slice(span[0], span[1]), span };
      }
      if (r.status === "confirmed") {
        downgraded++;
        return {
          ...r,
          status: "unclear",
          original_quote: "",
          span: null,
          explanation: `${r.explanation} Moved to Unclear because the quoted text was not found in the request.`.trim(),
        };
      }
      return { ...r, original_quote: "", span: null };
    });

  const seen = new Set<string>();
  const vague_spans: AnalysisResult["vague_spans"] = [];
  for (const term of out.vague_terms) {
    const key = term.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const span = findSpan(text, term, true);
    if (span) vague_spans.push({ term: text.slice(span[0], span[1]), span });
  }

  return {
    ...base,
    check: { quotes_total: total, quotes_verified: verified, downgraded },
    is_project_request: true,
    project_summary: out.project_summary,
    requirements,
    deliverables: out.deliverables.filter((d) => d.item.trim()),
    client_questions: [...out.client_questions]
      .filter((q) => q.question.trim())
      .sort((a, b) => ORDER[a.priority] - ORDER[b.priority]),
    vague_spans,
  };
}
