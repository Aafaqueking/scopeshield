import type { Requirement, Status, WithId } from "@/lib/types";

type Item = WithId<Requirement>;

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
    <section className={`group g-${status}`} aria-labelledby={`g-${status}`}>
      <div className="row between">
        <h2 id={`g-${status}`} className="h2">
          {title} <span className="count">{items.length}</span>
        </h2>
        <button type="button" className="link" onClick={() => onAdd(status)}>
          Add item
        </button>
      </div>
      <p className="muted small">{hint}</p>
      {items.length === 0 && <p className="empty">Nothing here.</p>}
      {items.map((r) => (
        <div key={r.id} className="card">
          <input
            className="input"
            aria-label="Requirement"
            value={r.requirement}
            onChange={(e) => onChange(r.id, { requirement: e.target.value })}
          />
          {r.original_quote && <blockquote className="quote">{r.original_quote}</blockquote>}
          <textarea
            className="input"
            aria-label="Explanation"
            rows={2}
            value={r.explanation}
            onChange={(e) => onChange(r.id, { explanation: e.target.value })}
          />
          <div className="row between">
            <select
              className="input narrow"
              aria-label="Status"
              value={r.status}
              onChange={(e) => onChange(r.id, { status: e.target.value as Status })}
            >
              <option value="confirmed">Confirmed</option>
              <option value="unclear">Unclear</option>
              <option value="missing">Missing</option>
            </select>
            <button type="button" className="link danger" onClick={() => onRemove(r.id)}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
