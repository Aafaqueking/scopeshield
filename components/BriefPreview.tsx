import type { ReactNode } from "react";
import CopyButton from "./CopyButton";

type Block =
  | { kind: "h1" | "h2" | "p" | "quote"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "tasks"; items: { done: boolean; text: string }[] };

/**
 * Turns the exact Markdown that buildBrief() writes into blocks.
 * It understands only that format: "# ", "## ", "- ", "- [ ] ", "- [x] ", "1. ", "> " and plain lines.
 */
function parseBrief(md: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flushPara = () => {
    if (para.length > 0) blocks.push({ kind: "p", text: para.join("\n") });
    para = [];
  };

  for (const line of md.split("\n")) {
    const task = /^- \[( |x)\] (.*)$/.exec(line);
    const bullet = /^- (.*)$/.exec(line);
    const numbered = /^\d+\. (.*)$/.exec(line);
    const quote = /^> ?(.*)$/.exec(line);
    const last = blocks[blocks.length - 1];

    if (line.trim() === "") {
      flushPara();
    } else if (line.startsWith("## ")) {
      flushPara();
      blocks.push({ kind: "h2", text: line.slice(3) });
    } else if (line.startsWith("# ")) {
      flushPara();
      blocks.push({ kind: "h1", text: line.slice(2) });
    } else if (task) {
      flushPara();
      const item = { done: task[1] === "x", text: task[2] };
      if (last && last.kind === "tasks") last.items.push(item);
      else blocks.push({ kind: "tasks", items: [item] });
    } else if (bullet) {
      flushPara();
      if (last && last.kind === "ul") last.items.push(bullet[1]);
      else blocks.push({ kind: "ul", items: [bullet[1]] });
    } else if (numbered) {
      flushPara();
      if (last && last.kind === "ol") last.items.push(numbered[1]);
      else blocks.push({ kind: "ol", items: [numbered[1]] });
    } else if (quote) {
      flushPara();
      if (last && last.kind === "quote") last.text += `\n${quote[1]}`;
      else blocks.push({ kind: "quote", text: quote[1] });
    } else {
      para.push(line);
    }
  }
  flushPara();
  return blocks;
}

function renderBlock(b: Block, i: number): ReactNode {
  switch (b.kind) {
    case "h1":
      return (
        <h3 key={i} className="brief-h1">
          {b.text}
        </h3>
      );
    case "h2":
      return (
        <h4 key={i} className="brief-h2">
          {b.text}
        </h4>
      );
    case "p":
      return (
        <p key={i} className="brief-p">
          {b.text}
        </p>
      );
    case "quote":
      return (
        <blockquote key={i} className="brief-quote">
          {b.text}
        </blockquote>
      );
    case "ul":
      return (
        <ul key={i} className="brief-list">
          {b.items.map((t, j) => (
            <li key={j}>{t}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol key={i} className="brief-list brief-ol">
          {b.items.map((t, j) => (
            <li key={j}>{t}</li>
          ))}
        </ol>
      );
    case "tasks":
      return (
        <ul key={i} className="brief-tasks">
          {b.items.map((t, j) => (
            <li key={j} className={t.done ? "brief-task is-done" : "brief-task"}>
              <span className="brief-box" aria-hidden="true" />
              <span className="sr-only">{t.done ? "Done: " : "Not done: "}</span>
              <span>{t.text}</span>
            </li>
          ))}
        </ul>
      );
  }
}

export default function BriefPreview({ text }: { text: string }) {
  return (
    <section className="card" aria-labelledby="brief-title">
      <div className="panel-head">
        <h2 id="brief-title" className="panel-title">
          Brief to share
        </h2>
        {/* The button copies the original Markdown string, not the rendered view below. */}
        <CopyButton text={text} label="Copy brief" />
      </div>
      <p className="muted small">Built from the items above. Edit them and this updates.</p>
      <div className="brief-doc" role="region" aria-label="Brief preview" tabIndex={0}>
        {parseBrief(text).map(renderBlock)}
      </div>
    </section>
  );
}
