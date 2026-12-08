"use client";
import { useState } from "react";
import type { Requirement, Status, WithId } from "@/lib/types";

type Item = WithId<Requirement>;

const STATUS_LABEL: Record<Status, string> = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
};

interface Draft {
  requirement: string;
  explanation: string;
  status: Status;
}

interface CardProps {
  item: Item;
  onChange: (id: number, patch: Partial<Requirement>) => void;
  onRemove: (id: number) => void;
}

function RequirementCard({ item, onChange, onRemove }: CardProps) {
  // A freshly added item is completely empty, so it opens straight in edit mode.
  const isBlank = !item.requirement && !item.explanation && !item.original_quote;
  const [editing, setEditing] = useState(isBlank);
  const [draft, setDraft] = useState<Draft>({
    requirement: item.requirement,
    explanation: item.explanation,
    status: item.status,
  });

  function startEdit() {
    setDraft({ requirement: item.requirement, explanation: item.explanation, status: item.status });
    setEditing(true);
  }

  function save() {
    // Only these three fields are ever written. original_quote and span are never touched.
    onChange(item.id, {
      requirement: draft.requirement,
      explanation: draft.explanation,
      status: draft.status,
    });
    setEditing(false);
  }

  function cancel() {
    // Cancelling a brand-new empty item discards the item; cancelling an existing item changes nothing.
    if (isBlank) onRemove(item.id);
    setEditing(false);
  }

  if (editing) {
    return (
      <article className="req-card">
        <div className="edit-form">
          <label className="field-label" htmlFor={`rt-${item.id}`}>
            Requirement
          </label>
          <input
            id={`rt-${item.id}`}
            className="input"
            value={draft.requirement}
            onChange={(e) => setDraft({ ...draft, requirement: e.target.value })}
          />
          {item.original_quote && <blockquote className="quote">{item.original_quote}</blockquote>}
          <label className="field-label" htmlFor={`re-${item.id}`}>
            Explanation
          </label>
          <textarea
            id={`re-${item.id}`}
            className="input"
            rows={3}
            value={draft.explanation}
            onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
          />
          <label className="field-label" htmlFor={`rs-${item.id}`}>
            Status
          </label>
          <select
            id={`rs-${item.id}`}
            className="input narrow"
            value={draft.status}
            onChange={(e) => setDraft({ ...draft, status: e.target.value as Status })}
          >
            <option value="confirmed">Confirmed</option>
            <option value="unclear">Unclear</option>
            <option value="missing">Missing</option>
          </select>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={save}
              disabled={draft.requirement.trim().length === 0}
            >
              Save
            </button>
            <button type="button" className="btn btn-grey btn-sm" onClick={cancel}>
              Cancel
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="req-card">
      <div className="req-head">
        <h3 className="req-title">{item.requirement}</h3>
        <span className={`badge badge-${item.status}`}>{STATUS_LABEL[item.status]}</span>
      </div>
      {item.original_quote && <blockquote className="quote">{item.original_quote}</blockquote>}
      {item.explanation && <p className="req-explain">{item.explanation}</p>}
      <div className="btn-row">
        <button
          type="button"
          className="btn btn-grey btn-sm"
          aria-label={`Edit ${item.requirement}`}
          onClick={startEdit}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          aria-label={`Remove ${item.requirement}`}
          onClick={() => onRemove(item.id)}
        >
          Remove
        </button>
      </div>
    </article>
  );
}

interface Props {
  title: string;
  hint: string;
  status: Status;
  items: Item[];
  onChange: (id: number, patch: Partial<Requirement>) => void;
  onRemove: (id: number) => void;
  onAdd: (status: Status) => void;
}

export default function RequirementGroup({ title, hint, status, items, onChange, onRemove, onAdd }: Props) {
  return (
    <section className={`card group group-${status}`} aria-labelledby={`g-${status}`}>
      <div className="panel-head">
        <h2 id={`g-${status}`} className="panel-title">
          <span className={`dot dot-${status}`} aria-hidden="true" />
          {title}
          <span className={`count count-${status}`}>{items.length}</span>
        </h2>
        <button
          type="button"
          className="btn btn-soft btn-sm"
          aria-describedby={`g-${status}`}
          onClick={() => onAdd(status)}
        >
          Add item
        </button>
      </div>
      <p className="muted small">{hint}</p>
      {items.length === 0 && <p className="empty">Nothing here.</p>}
      <div className="stack">
        {items.map((r) => (
          <RequirementCard key={r.id} item={r} onChange={onChange} onRemove={onRemove} />
        ))}
      </div>
    </section>
  );
}
