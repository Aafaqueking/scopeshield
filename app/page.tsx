"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AnalysisResult, ClientQuestion, Requirement, Status, WithId } from "@/lib/types";
import { buildBrief } from "@/lib/brief";
import RequestForm from "@/components/RequestForm";
import MarkedRequest from "@/components/MarkedRequest";
import RequirementGroup from "@/components/RequirementGroup";
import Deliverables, { type DeliverableItem } from "@/components/Deliverables";
import Questions from "@/components/Questions";
import BriefPreview from "@/components/BriefPreview";
import ThemeToggle, { type ThemeMode } from "@/components/ThemeToggle";

// ---- Theme (the page owns the preference) -------------------------------------------------
// The inline script in app/layout.tsx applies the saved theme before first paint. This code keeps it in sync afterwards.
const THEME_KEY = "scopeshield-theme";
const THEME_EVENT = "scopeshield-themechange";

function readMode(): ThemeMode {
  const v = document.documentElement.getAttribute("data-theme-mode");
  return v === "light" || v === "dark" || v === "system" ? v : "system";
}

function applyTheme(mode: ThemeMode) {
  const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.setAttribute("data-theme", dark ? "dark" : "light");
  root.setAttribute("data-theme-mode", mode);
  root.style.colorScheme = dark ? "dark" : "light";
  // The browser bar colour follows the page background variable, so it needs no colour value here.
  const colour = getComputedStyle(root).getPropertyValue("--bg").trim();
  if (colour) {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = colour;
  }
}

function setThemeMode(mode: ThemeMode) {
  try {
    window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Storage is blocked: the choice still applies for this visit because it lives on the <html> element.
  }
  applyTheme(mode);
  window.dispatchEvent(new Event(THEME_EVENT));
}

function subscribeTheme(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

// The server cannot know the visitor's theme, so it renders "system"; the client then reads the real value.
const serverThemeMode = (): ThemeMode => "system";

// ---- Navigation ---------------------------------------------------------------------------
type NavIconName = "home" | "brief" | "questions" | "settings";

const NAV: { id: string; label: string; icon: NavIconName; needsResult: boolean }[] = [
  { id: "section-home", label: "Home", icon: "home", needsResult: false },
  { id: "section-brief", label: "Brief", icon: "brief", needsResult: true },
  { id: "section-questions", label: "Questions", icon: "questions", needsResult: true },
  { id: "section-settings", label: "Settings", icon: "settings", needsResult: false },
];

function NavIcon({ name }: { name: NavIconName }) {
  const paths: Record<NavIconName, string> = {
    home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    brief: "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
    questions: "M12 17h.01M9.1 9a3 3 0 1 1 4.3 2.7c-.9.5-1.4 1.1-1.4 2.3M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
    settings: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4",
  };
  return (
    <svg
      className="nav-icon"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}

// ---- Dashboard pieces ---------------------------------------------------------------------
const RING_RADIUS = 48;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function ProgressRing({ confirmed, total, percent }: { confirmed: number; total: number; percent: number }) {
  return (
    <div className="card ring-card">
      <svg className="ring" viewBox="0 0 120 120" role="img" aria-label={`Brief completeness ${percent} percent`}>
        <circle className="ring-track" cx="60" cy="60" r={RING_RADIUS} fill="none" strokeWidth="12" />
        <circle
          className="ring-fill"
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - percent / 100)}
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="68" textAnchor="middle" className="ring-pct">
          {percent}%
        </text>
      </svg>
      <div className="ring-text">
        <p className="ring-label">Brief completeness</p>
        <p className="muted small">
          {confirmed} of {total} confirmed
        </p>
      </div>
    </div>
  );
}

function StatCard({ status, label, count }: { status: Status; label: string; count: number }) {
  return (
    <div className={`card stat stat-${status}`}>
      <span className={`dot dot-${status}`} aria-hidden="true" />
      <p className="stat-count">{count}</p>
      <p className="stat-label">{label}</p>
    </div>
  );
}

const GROUPS: { status: Status; title: string; hint: string }[] = [
  { status: "confirmed", title: "Confirmed", hint: "The client stated these. The quote is copied from the request." },
  { status: "unclear", title: "Unclear", hint: "Mentioned, but too vague or conflicting to build from." },
  { status: "missing", title: "Missing", hint: "Needed to price and plan the work, but never given." },
];

const THEME_NOTE: Record<ThemeMode, string> = {
  light: "Light mode is always on.",
  dark: "Dark mode is always on.",
  system: "System mode follows the colour preference your device or browser reports.",
};

const TRUST = ["Quote verification", "Missing requirements surfaced", "Editable project brief"];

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

  const themeMode = useSyncExternalStore(subscribeTheme, readMode, serverThemeMode);
  const [active, setActive] = useState("section-home");

  // Follow the OS/browser colour preference, but only while the mode is "system".
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (readMode() === "system") applyTheme("system");
    };
    query.addEventListener("change", onSystemChange);
    return () => query.removeEventListener("change", onSystemChange);
  }, []);

  // Highlight the navigation item for the section nearest the top of the screen.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      let current = "section-home";
      let best = -Infinity;
      for (const item of NAV) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= line && top > best) {
          best = top;
          current = item.id;
        }
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = "section-settings";
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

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

  const hasAnalysis = result !== null && result.is_project_request;

  // Counts come straight from the editable requirement list, so they change when the user edits.
  const counts: Record<Status, number> = { confirmed: 0, unclear: 0, missing: 0 };
  reqs.forEach((r) => {
    counts[r.status] += 1;
  });
  const total = counts.confirmed + counts.unclear + counts.missing;
  const percent = total === 0 ? 0 : Math.round((counts.confirmed / total) * 100);

  return (
    <div className="app">
      <div className="shell">
        <div className="brand">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <span className="brand-name">ScopeShield</span>
          <span className="pill">Round 2</span>
        </div>
        <nav aria-label="Sections">
          <ul className="nav-list">
            {NAV.map((item) => {
              const enabled = !item.needsResult || hasAnalysis;
              return (
                <li key={item.id}>
                  {enabled ? (
                    <a
                      href={`#${item.id}`}
                      className="nav-item"
                      aria-current={active === item.id ? "location" : undefined}
                      onClick={() => setActive(item.id)}
                    >
                      <NavIcon name={item.icon} />
                      <span className="nav-label">{item.label}</span>
                    </a>
                  ) : (
                    <span className="nav-item is-disabled" aria-disabled="true" title="Check a client request first">
                      <NavIcon name={item.icon} />
                      <span className="nav-label">{item.label}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="shell-foot">
          <p className="muted small">Built solo for CodeAstra India 2026</p>
        </div>
      </div>

      <main className="main">
        <div id="section-home">
          <header className="page-head">
            <div className="head-row">
              <div className="head-text">
                <h1 className="h1">ScopeShield</h1>
                <p className="subtitle subtitle-mobile">Scope protection overview</p>
                <p className="subtitle subtitle-desktop">
                  Review your scope and resolve unclear or missing requirements before you start work.
                </p>
              </div>
              <ThemeToggle mode={themeMode} onChange={setThemeMode} />
            </div>
            <ul className="trust" aria-label="What ScopeShield does">
              {TRUST.map((t) => (
                <li key={t}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </header>

          <RequestForm text={text} setText={setText} onSubmit={analyze} loading={loading} />
        </div>

        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}

        {result && !result.is_project_request && (
          <p role="status" className="alert">
            {result.project_summary || "This does not look like a project request."}
          </p>
        )}

        {result && result.is_project_request && (
          <div aria-live="polite" className="results">
            <p className="summary">{result.project_summary}</p>
            <p className="muted small">
              {result.check.quotes_verified} of {result.check.quotes_total} quotes were found word for word in the
              request
              {result.check.downgraded > 0
                ? `; ${result.check.downgraded} confirmed item(s) were moved to Unclear because their quote could not be verified.`
                : "."}
            </p>

            <div className="dash">
              <ProgressRing confirmed={counts.confirmed} total={total} percent={percent} />
              <StatCard status="confirmed" label="Confirmed" count={counts.confirmed} />
              <StatCard status="unclear" label="Unclear" count={counts.unclear} />
              <StatCard status="missing" label="Missing" count={counts.missing} />
            </div>

            <div className="workspace">
              <div className="col">
                <MarkedRequest text={result.source_text} requirements={reqs} vague={result.vague_spans} />
                {GROUPS.map((g) => (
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
              <div className="col">
                <div id="section-questions">
                  <Questions
                    items={qs}
                    onChange={(qid, patch) => setQs((p) => p.map((q) => (q.id === qid ? { ...q, ...patch } : q)))}
                    onRemove={(qid) => setQs((p) => p.filter((q) => q.id !== qid))}
                    onAdd={() => setQs((p) => [...p, { id: id(), question: "", priority: "medium", reason: "" }])}
                  />
                </div>
                <Deliverables
                  items={dels}
                  onChange={(did, patch) => setDels((p) => p.map((d) => (d.id === did ? { ...d, ...patch } : d)))}
                  onRemove={(did) => setDels((p) => p.filter((d) => d.id !== did))}
                  onAdd={() => setDels((p) => [...p, { id: id(), item: "", based_on: "", done: false }])}
                />
                <div id="section-brief">
                  <BriefPreview text={brief} />
                </div>
              </div>
            </div>
          </div>
        )}

        <section id="section-settings" className="card settings" aria-labelledby="settings-title">
          <h2 id="settings-title" className="panel-title">
            Appearance
          </h2>
          <p>{THEME_NOTE[themeMode]}</p>
          <p className="muted small">Change it with the theme button at the top of the page.</p>
        </section>
      </main>
    </div>
  );
}
