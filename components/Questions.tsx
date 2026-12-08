import type { ClientQuestion, Priority, WithId } from "@/lib/types";
import { questionsText } from "@/lib/brief";
import CopyButton from "./CopyButton";

const PRIORITY_LABEL: Record<Priority, string> = {
  high: "High priority",
  medium: "Medium priority",
  low: "Low priority",
};

interface Props {
  items: WithId<ClientQuestion>[];
  onChange: (id: number, patch: Partial<ClientQuestion>) => void;
  onRemove: (id: number) => void;
  onAdd: () => void;
}

export default function Questions({ items, onChange, onRemove, onAdd }: Props) {
  return (
    <section className="card" aria-labelledby="q-title">
      <div className="panel-head">
        <h2 id="q-title" className="panel-title">
          Questions to send the client
        </h2>
        <div className="btn-row">
          <button type="button" className="btn btn-soft btn-sm" onClick={onAdd}>
            Add question
          </button>
          <CopyButton text={questionsText(items)} label="Copy questions" />
        </div>
      </div>
      {items.length === 0 && <p className="empty">No questions needed.</p>}
      <div className="stack">
        {items.map((q) => (
          <div key={q.id} className="req-card">
            <div className="q-top">
              <span className={`badge badge-prio-${q.priority}`}>{PRIORITY_LABEL[q.priority]}</span>
              {q.reason && <span className="muted small">About: {q.reason}</span>}
            </div>
            <textarea
              className="input"
              aria-label="Question"
              rows={2}
              value={q.question}
              onChange={(e) => onChange(q.id, { question: e.target.value })}
            />
            <div className="panel-head">
              <select
                className="input narrow"
                aria-label="Priority"
                value={q.priority}
                onChange={(e) => onChange(q.id, { priority: e.target.value as Priority })}
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                aria-label={`Remove question ${q.question.slice(0, 40)}`}
                onClick={() => onRemove(q.id)}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
