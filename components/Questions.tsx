import type { ClientQuestion, Priority, WithId } from "@/lib/types";
import { questionsText } from "@/lib/brief";
import CopyButton from "./CopyButton";

interface Props {
  items: WithId<ClientQuestion>[];
  onChange: (id: number, patch: Partial<ClientQuestion>) => void;
  onRemove: (id: number) => void;
  onAdd: () => void;
}

export default function Questions({ items, onChange, onRemove, onAdd }: Props) {
  return (
    <section className="panel" aria-labelledby="q-title">
      <div className="row between">
        <h2 id="q-title" className="h2">
          Questions to send the client
        </h2>
        <div className="row">
          <button type="button" className="link" onClick={onAdd}>
            Add question
          </button>
          <CopyButton text={questionsText(items)} label="Copy questions" />
        </div>
      </div>
      {items.length === 0 && <p className="empty">No questions needed.</p>}
      {items.map((q) => (
        <div key={q.id} className="card">
          <textarea
            className="input"
            aria-label="Question"
            rows={2}
            value={q.question}
            onChange={(e) => onChange(q.id, { question: e.target.value })}
          />
          <div className="row between">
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
            <button type="button" className="link danger" onClick={() => onRemove(q.id)}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
