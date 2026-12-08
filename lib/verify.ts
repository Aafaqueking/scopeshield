import type { ModelOutput } from "./schema";
import type { AnalysisResult, ClientQuestion, Priority, Requirement } from "./types";
import { findSpan } from "./span";

const ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

// "like Uber", "similar to Airbnb": names a product but not which features to copy.
const LIKE_X = /\b(?:[Ll]ike|[Ss]imilar to|[Ii]nspired by|[Ss]ame as)\s+(?:an?\s+|the\s+)?[A-Z][A-Za-z0-9]+/;

const DEADLINE_NAME = /deadline|timeline|\bdue\b|deliver|completion|launch|finish/i;
const TIME_WORDS = /\b(by|before|within|until|deadline|due|asap)\b/i;

const isBudget = (name: string) => /budget/i.test(name);

// A summary may not add platform words the client never wrote (e.g. "mobile" when only "app" was said).
const RISKY_WORDS = /\b(mobile|web|ios|android|website|desktop|cloud)\b/gi;
function safeSummary(text: string, summary: string): string {
  const lower = text.toLowerCase();
  const bad = (summary.match(RISKY_WORDS) ?? []).some((w) => !lower.includes(w.toLowerCase()));
  if (!bad) return summary;
  const t = text.replace(/\s+/g, " ").trim();
  return `The client wrote: ${t.length > 180 ? `${t.slice(0, 180)}...` : t}`;
}

interface Draft extends Requirement {
  question: string;
  priority: Priority;
}

/**
 * Server-side firewall. Nothing the model says is trusted:
 * - a quote is kept only if it really appears in the client's text
 * - a "confirmed" item with no real quote is moved to "unclear"
 * - "like X" and budgets without an amount can never stay "confirmed"
 * - every unclear or missing item is guaranteed to get a question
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

  // quoteFailure = true only when the quote was NOT found in the request (shown to the user as a count).
  const demote = (d: Draft, why: string, quoteFailure: boolean, priority?: Priority): Draft => {
    if (quoteFailure) downgraded++;
    return {
      ...d,
      status: "unclear",
      explanation: `${d.explanation} ${why}`.trim(),
      priority: priority ?? (d.priority === "low" ? "medium" : d.priority),
    };
  };

  const seenNames = new Set<string>();
  const drafts: Draft[] = [];

  for (const r of out.requirements) {
    const name = r.requirement.trim();
    if (!name || seenNames.has(name.toLowerCase())) continue;
    seenNames.add(name.toLowerCase());

    let d: Draft = {
      requirement: name,
      status: r.status,
      original_quote: "",
      explanation: r.explanation.trim(),
      span: null,
      question: r.question.trim(),
      priority: r.priority,
    };

    if (r.status !== "missing") {
      total++;
      const span = findSpan(text, r.original_quote);
      if (span) {
        verified++;
        d.original_quote = text.slice(span[0], span[1]);
        d.span = span;
      } else if (r.status === "confirmed") {
        d = demote(d, "Moved to Unclear because the quoted text was not found in the request.", true);
      }
    }

    if (d.status === "confirmed" && LIKE_X.test(d.original_quote)) {
      d = demote(d, "Naming another product does not say which of its features are wanted.", false, "high");
    }
    if (d.status === "confirmed" && isBudget(d.requirement) && !/\d/.test(d.original_quote)) {
      d = demote(d, "No amount or range was given.", false, "high");
    }
    drafts.push(d);
  }

  // A freelancer always needs a budget figure. Add it if the model forgot it.
  if (!drafts.some((d) => isBudget(d.requirement))) {
    drafts.push({
      requirement: "Budget amount",
      status: "missing",
      original_quote: "",
      explanation: "No budget amount or range was given.",
      span: null,
      question: "",
      priority: "high",
    });
  }

  // A start date is not a deadline. If no delivery date is covered anywhere, add it.
  const START_WORDS = /\b(start|starting|begin|beginning|kick-?off)\b/i;
  const covers = (d: Draft) =>
    (DEADLINE_NAME.test(d.requirement) && !START_WORDS.test(d.requirement)) ||
    (d.status !== "missing" && TIME_WORDS.test(d.original_quote));
  if (!drafts.some(covers)) {
    drafts.push({
      requirement: "Delivery deadline",
      status: "missing",
      original_quote: "",
      explanation: "No date was given for when the finished work is needed.",
      span: null,
      question: "By what date do you need the finished work delivered?",
      priority: "high",
    });
  }

  // Guarantee a question for every unclear and missing item.
  const client_questions: ClientQuestion[] = [];
  for (const d of drafts) {
    if (d.status === "confirmed") continue;
    let question = d.question;
    let priority: Priority = d.priority;
    if (isBudget(d.requirement)) {
      priority = "high";
      if (!question || d.status !== "missing") {
        question = "What budget amount or range do you have in mind for this project?";
      }
    }
    if (!question && LIKE_X.test(d.original_quote)) {
      question = `You wrote "${d.original_quote}". Which specific features of it do you want, and which should be left out?`;
    }
    if (!question) {
      question =
        d.status === "unclear" && d.original_quote
          ? `You wrote "${d.original_quote}". What exactly do you mean, and can you give an example?`
          : `Can you give details about: ${d.requirement}?`;
    }
    client_questions.push({ question, priority, reason: d.requirement });
  }
  client_questions.sort((a, b) => ORDER[a.priority] - ORDER[b.priority]);

  const requirements: Requirement[] = drafts.map((d) => ({
    requirement: d.requirement,
    status: d.status,
    original_quote: d.original_quote,
    explanation: d.explanation,
    span: d.span,
  }));

  const seenTerms = new Set<string>();
  const vague_spans: AnalysisResult["vague_spans"] = [];
  for (const term of out.vague_terms) {
    const key = term.trim().toLowerCase();
    if (!key || seenTerms.has(key)) continue;
    seenTerms.add(key);
    const span = findSpan(text, term, true);
    if (span) vague_spans.push({ term: text.slice(span[0], span[1]), span });
  }

  return {
    ...base,
    check: { quotes_total: total, quotes_verified: verified, downgraded },
    is_project_request: true,
    project_summary: safeSummary(text, out.project_summary),
    requirements,
    deliverables: out.deliverables.filter((d) => d.item.trim()),
    client_questions,
    vague_spans,
  };
}
