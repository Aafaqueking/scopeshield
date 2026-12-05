import type { ClientQuestion, Requirement } from "./types";

export interface BriefInput {
  summary: string;
  requirements: Requirement[];
  deliverables: { item: string; done: boolean }[];
  questions: ClientQuestion[];
  source: string;
}

export function buildBrief(b: BriefInput): string {
  const by = (s: Requirement["status"]) => b.requirements.filter((r) => r.status === s);
  const lines: string[] = ["# Project brief", ""];
  if (b.summary.trim()) lines.push(b.summary.trim(), "");

  lines.push("## Confirmed by the client");
  const c = by("confirmed");
  if (c.length === 0) lines.push("- Nothing was stated clearly enough to confirm.");
  c.forEach((r) => lines.push(`- ${r.requirement}${r.original_quote ? ` (client wrote: "${r.original_quote}")` : ""}`));

  lines.push("", "## Unclear, needs an answer");
  const u = by("unclear");
  if (u.length === 0) lines.push("- None");
  u.forEach((r) => lines.push(`- ${r.requirement}${r.explanation ? `: ${r.explanation}` : ""}`));

  lines.push("", "## Missing, never provided");
  const m = by("missing");
  if (m.length === 0) lines.push("- None");
  m.forEach((r) => lines.push(`- ${r.requirement}${r.explanation ? `: ${r.explanation}` : ""}`));

  lines.push("", "## Deliverables checklist");
  if (b.deliverables.length === 0) lines.push("- None listed");
  b.deliverables.forEach((d) => lines.push(`- [${d.done ? "x" : " "}] ${d.item}`));

  lines.push("", "## Questions for the client");
  if (b.questions.length === 0) lines.push("None");
  b.questions.forEach((q, i) => lines.push(`${i + 1}. ${q.question}`));

  lines.push("", "## Original request", ...b.source.split("\n").map((l) => `> ${l}`));
  return lines.join("\n");
}

export function questionsText(qs: ClientQuestion[]): string {
  return qs.map((q, i) => `${i + 1}. ${q.question}`).join("\n");
}
