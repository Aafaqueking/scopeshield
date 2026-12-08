import type { ReactNode } from "react";
import type { Requirement, Span } from "@/lib/types";

interface Mark {
  start: number;
  end: number;
  kind: "confirmed" | "unclear" | "vague";
}

export default function MarkedRequest({
  text,
  requirements,
  vague,
}: {
  text: string;
  requirements: Requirement[];
  vague: { term: string; span: Span }[];
}) {
  const marks: Mark[] = [];
  vague.forEach((v) => marks.push({ start: v.span[0], end: v.span[1], kind: "vague" }));
  requirements.forEach((r) => {
    if (r.span && r.status !== "missing") {
      marks.push({ start: r.span[0], end: r.span[1], kind: r.status });
    }
  });
  marks.sort((a, b) => a.start - b.start || (a.kind === "vague" ? -1 : 1));

  const parts: ReactNode[] = [];
  let pos = 0;
  marks.forEach((m, i) => {
    // Overlapping marks are skipped, so a span is never drawn twice.
    if (m.start < pos) return;
    if (m.start > pos) parts.push(text.slice(pos, m.start));
    parts.push(
      <mark key={i} className={`mk mk-${m.kind}`}>
        {text.slice(m.start, m.end)}
      </mark>
    );
    pos = m.end;
  });
  parts.push(text.slice(pos));

  return (
    <section className="card" aria-labelledby="marked-title">
      <h2 id="marked-title" className="panel-title">
        What the client wrote
      </h2>
      <p className="marked">{parts}</p>
      <ul className="legend small">
        <li>
          <mark className="mk mk-confirmed">Underlined</mark> stated by the client
        </li>
        <li>
          <mark className="mk mk-unclear">Shaded</mark> unclear or vague wording
        </li>
        <li>Anything not marked was not said. Missing items are listed in the Missing section.</li>
      </ul>
    </section>
  );
}
