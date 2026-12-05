import CopyButton from "./CopyButton";

export default function BriefPreview({ text }: { text: string }) {
  return (
    <section className="panel" aria-labelledby="brief-title">
      <div className="row between">
        <h2 id="brief-title" className="h2">
          Brief to share
        </h2>
        <CopyButton text={text} label="Copy brief" />
      </div>
      <p className="muted small">Built from the items above. Edit them and this updates.</p>
      <pre className="brief">{text}</pre>
    </section>
  );
}
