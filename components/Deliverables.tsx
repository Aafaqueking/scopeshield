import type { Deliverable, WithId } from "@/lib/types";

export type DeliverableItem = WithId<Deliverable & { done: boolean }>;

interface Props {
  items: DeliverableItem[];
  onChange: (id: number, patch: Partial<DeliverableItem>) => void;
  onRemove: (id: number) => void;
  onAdd: () => void;
}

export default function Deliverables({ items, onChange, onRemove, onAdd }: Props) {
  return (
    <section className="card" aria-labelledby="del-title">
      <div className="panel-head">
        <h2 id="del-title" className="panel-title">
          Deliverables checklist
        </h2>
        <button type="button" className="btn btn-soft btn-sm" onClick={onAdd}>
          Add item
        </button>
      </div>
      {items.length === 0 && <p className="empty">No deliverables were stated clearly enough to list.</p>}
      <ul className="check-list">
        {items.map((d) => (
          <li key={d.id} className="check-row">
            <input
              type="checkbox"
              className="check"
              aria-label={`Done: ${d.item}`}
              checked={d.done}
              onChange={(e) => onChange(d.id, { done: e.target.checked })}
            />
            <input
              className={d.done ? "input is-done" : "input"}
              aria-label="Deliverable"
              value={d.item}
              onChange={(e) => onChange(d.id, { item: e.target.value })}
            />
            <button
              type="button"
              className="btn btn-danger btn-sm"
              aria-label={`Remove deliverable: ${d.item}`}
              onClick={() => onRemove(d.id)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
