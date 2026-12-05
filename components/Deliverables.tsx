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
    <section className="panel" aria-labelledby="del-title">
      <div className="row between">
        <h2 id="del-title" className="h2">
          Deliverables checklist
        </h2>
        <button type="button" className="link" onClick={onAdd}>
          Add item
        </button>
      </div>
      {items.length === 0 && <p className="empty">No deliverables were stated clearly enough to list.</p>}
      {items.map((d) => (
        <div key={d.id} className="row check">
          <input
            type="checkbox"
            aria-label={`Done: ${d.item}`}
            checked={d.done}
            onChange={(e) => onChange(d.id, { done: e.target.checked })}
          />
          <input
            className="input"
            aria-label="Deliverable"
            value={d.item}
            onChange={(e) => onChange(d.id, { item: e.target.value })}
          />
          <button type="button" className="link danger" onClick={() => onRemove(d.id)}>
            Remove
          </button>
        </div>
      ))}
    </section>
  );
}
