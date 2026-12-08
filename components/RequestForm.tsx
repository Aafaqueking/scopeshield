"use client";

const EXAMPLES = [
  "Hi, I need a modern website for my bakery. It should be fast and easy to use. I want people to be able to order online. Can you start this week?",
  "Build me a one-page website with five separate pages. Make it look professional and SEO friendly.",
  "We need an app like Uber but for dog walking. Make it simple and secure. Budget is flexible.",
];

interface Props {
  text: string;
  setText: (t: string) => void;
  onSubmit: () => void;
  loading: boolean;
}

export default function RequestForm({ text, setText, onSubmit, loading }: Props) {
  const tooShort = text.trim().length < 20;
  return (
    <section aria-labelledby="req-label" className="card form-card">
      <label id="req-label" htmlFor="req" className="form-label">
        Client request
      </label>
      <textarea
        id="req"
        className="input textarea"
        rows={7}
        value={text}
        maxLength={12000}
        onChange={(e) => setText(e.target.value)}
        aria-describedby="req-count"
        placeholder="Paste the email, DM or marketplace message exactly as the client sent it."
      />
      <p id="req-count" className="form-meta">
        <span>{text.length.toLocaleString("en-US")} / 12,000 characters</span>
        {tooShort && <span>Minimum 20 characters</span>}
      </p>
      <div className="form-actions">
        <div className="chips">
          <span className="muted small">Try an example:</span>
          {EXAMPLES.map((ex, i) => (
            <button key={i} type="button" className="chip" onClick={() => setText(ex)}>
              Example {i + 1}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onSubmit}
          disabled={loading || tooShort}
          aria-busy={loading}
        >
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? "Checking the request" : "Check this request"}
        </button>
      </div>
      <p role="status" className="sr-only">
        {loading ? "Checking the request. This can take several seconds." : ""}
      </p>
      <p className="muted small disclaimer">
        Do not paste confidential client details. The text is sent to an AI service on a free plan.
      </p>
    </section>
  );
}
