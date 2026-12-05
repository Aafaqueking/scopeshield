"use client";
import { useMemo, useRef, useState } from "react";
import type { AnalysisResult, ClientQuestion, Requirement, Status, WithId } from "@/lib/types";
import { buildBrief } from "@/lib/brief";
import RequestForm from "@/components/RequestForm";
import MarkedRequest from "@/components/MarkedRequest";
import RequirementGroup from "@/components/RequirementGroup";
import Deliverables, { type DeliverableItem } from "@/components/Deliverables";
import Questions from "@/components/Questions";
import BriefPreview from "@/components/BriefPreview";

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [reqs, setReqs] = useState<WithId<Requirement>[]>([]);
  const [dels, setDels] = useState<DeliverableItem[]>([]);
  const [qs, setQs] = useState<WithId<ClientQuestion>[]>([]);
  const nextId = useRef(1);
  const id = () => nextId.current++;

  async function analyze() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_text: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
      const r = data as AnalysisResult;
      setResult(r);
      setReqs(r.requirements.map((x) => ({ ...x, id: id() })));
      setDels(r.deliverables.map((x) => ({ ...x, done: false, id: id() })));
      setQs(r.client_questions.map((x) => ({ ...x, id: id() })));
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  const brief = useMemo(
    () =>
      result
        ? buildBrief({
            summary: result.project_summary,
            requirements: reqs,
            deliverables: dels,
            questions: qs,
            source: result.source_text,
          })
        : "",
    [result, reqs, dels, qs]
  );

  const groups: { status: Status; title: string; hint: string }[] = [
    { status: "confirmed", title: "Confirmed", hint: "The client stated these. The quote is copied from the request." },
    { status: "unclear", title: "Unclear", hint: "Mentioned, but too vague or conflicting to build from." },
    { status: "missing", title: "Missing", hint: "Needed to price and plan the work, but never given." },
  ];

  return (
    <main className="wrap">
      <header className="top">
        <h1 className="h1">ScopeShield</h1>
        <p className="lede">
          Paste a client request. See what they actually said, what is vague, and what is missing, then send the
          questions back before you start work.
        </p>
      </header>

      <RequestForm text={text} setText={setText} onSubmit={analyze} loading={loading} />

      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}

      {result && !result.is_project_request && (
        <p className="alert">{result.project_summary || "This does not look like a project request."}</p>
      )}

      {result && result.is_project_request && (
        <div aria-live="polite">
          <p className="summary">{result.project_summary}</p>
          <p className="muted small">
            {result.check.quotes_verified} of {result.check.quotes_total} quotes were found word for word in the
            request
            {result.check.downgraded > 0
              ? `; ${result.check.downgraded} confirmed item(s) were moved to Unclear because their quote could not be verified.`
              : "."}
          </p>

          <div className="cols">
            <MarkedRequest text={result.source_text} requirements={reqs} vague={result.vague_spans} />
            <div>
              {groups.map((g) => (
                <RequirementGroup
                  key={g.status}
                  {...g}
                  items={reqs.filter((r) => r.status === g.status)}
                  onChange={(rid, patch) => setReqs((p) => p.map((r) => (r.id === rid ? { ...r, ...patch } : r)))}
                  onRemove={(rid) => setReqs((p) => p.filter((r) => r.id !== rid))}
                  onAdd={(status) =>
                    setReqs((p) => [
                      ...p,
                      { id: id(), requirement: "", status, original_quote: "", explanation: "", span: null },
                    ])
                  }
                />
              ))}
            </div>
          </div>

          <div className="cols2">
            <Deliverables
              items={dels}
              onChange={(did, patch) => setDels((p) => p.map((d) => (d.id === did ? { ...d, ...patch } : d)))}
              onRemove={(did) => setDels((p) => p.filter((d) => d.id !== did))}
              onAdd={() => setDels((p) => [...p, { id: id(), item: "", based_on: "", done: false }])}
            />
            <Questions
              items={qs}
              onChange={(qid, patch) => setQs((p) => p.map((q) => (q.id === qid ? { ...q, ...patch } : q)))}
              onRemove={(qid) => setQs((p) => p.filter((q) => q.id !== qid))}
              onAdd={() => setQs((p) => [...p, { id: id(), question: "", priority: "medium", reason: "" }])}
            />
          </div>

          <BriefPreview text={brief} />
        </div>
      )}
    </main>
  );
}
