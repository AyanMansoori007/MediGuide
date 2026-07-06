import { useEffect, useRef, useState } from "react";

/* -------------------------------------------------------------------------
 * Small inline icon set (no external icon dependency required)
 * ---------------------------------------------------------------------- */
const IconSend = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

const IconPulse = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M3 12h4l2 8 4-16 2 8h6" />
  </svg>
);

const IconCheck = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconAlert = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconPill = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
    <path d="m8.5 8.5 7 7" />
  </svg>
);

const IconSparkle = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12 2l1.8 5.4L19 9l-5.2 1.6L12 16l-1.8-5.4L5 9l5.2-1.6L12 2z" />
  </svg>
);

/* -------------------------------------------------------------------------
 * Severity styling map
 * ---------------------------------------------------------------------- */
const SEVERITY_STYLES = {
  low: {
    badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
    ring: "ring-emerald-500/30",
    bar: "bg-emerald-500",
  },
  medium: {
    badge: "bg-amber-500/10 text-amber-300 border-amber-500/30",
    ring: "ring-amber-500/30",
    bar: "bg-amber-500",
  },
  high: {
    badge: "bg-rose-500/10 text-rose-300 border-rose-500/30",
    ring: "ring-rose-500/30",
    bar: "bg-rose-500",
  },
  unknown: {
    badge: "bg-slate-500/10 text-slate-300 border-slate-500/30",
    ring: "ring-slate-500/30",
    bar: "bg-slate-500",
  },
};

const SUGGESTED_PROMPTS = [
  "I have a runny nose, sneezing, and a mild sore throat",
  "Throbbing headache with sensitivity to light and nausea",
  "Burning sensation when urinating and frequent urge to go",
  "Persistent cough with chest tightness and shortness of breath",
];

const API_BASE = "/api";

export default function MediGuideDashboard() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text:
        "Hi, I'm your MediGuide companion. Tell me what you're feeling in your own words — for example \"I've had a sore throat and mild fever since yesterday\" — and I'll put together a clinical-style assessment for you.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((res) => res.json())
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong while analyzing your symptoms.");
      }

      setReport(data);
      setBackendOnline(true);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Based on what you've described, this looks most consistent with ${data.prediction.condition} (${Math.round(
            data.prediction.confidence * 100
          )}% confidence). I've put together a full report on the right — take a look, and let me know if you'd like to describe anything else.`,
        },
      ]);
    } catch (err) {
      setBackendOnline(false);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          error: true,
          text:
            err.message === "Failed to fetch"
              ? "I can't reach the MediGuide backend right now. Make sure the Flask server is running on http://localhost:5000 (python app.py)."
              : err.message,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 font-body">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute top-1/2 -right-40 h-96 w-96 rounded-full bg-emerald-600/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex h-screen max-w-7xl flex-col p-4 md:p-6">
        {/* Top bar */}
        <header className="mb-4 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 shadow-glow">
              <IconPulse className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold tracking-tight text-white">MediGuide</h1>
              <p className="text-xs text-slate-400">AI symptom-to-treatment companion</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                backendOnline === null
                  ? "bg-slate-500 animate-pulse"
                  : backendOnline
                  ? "bg-emerald-400"
                  : "bg-rose-400"
              }`}
            />
            <span className="text-slate-300">
              {backendOnline === null ? "Checking backend..." : backendOnline ? "Model online" : "Backend offline"}
            </span>
          </div>
        </header>

        {/* Main split panel */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-5">
          {/* LEFT: Chat panel */}
          <div className="flex min-h-0 flex-col rounded-3xl border border-white/10 bg-slate-900/60 shadow-panel backdrop-blur lg:col-span-2">
            <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700">
                <IconSparkle className="h-4 w-4 text-white" />
                {loading && (
                  <span className="absolute -inset-1 animate-pulse-slow rounded-full ring-2 ring-indigo-400/50" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-white">MediGuide AI</p>
                <p className="text-xs text-slate-400">{loading ? "typing..." : "here to help"}</p>
              </div>
            </div>

            <div ref={scrollRef} className="scroll-thin flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {messages.map((m, i) => (
                <ChatBubble key={i} message={m} />
              ))}
              {loading && <TypingBubble />}
            </div>

            {messages.length <= 1 && (
              <div className="flex flex-wrap gap-2 border-t border-white/10 px-5 py-3">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => sendMessage(p)}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-indigo-200"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-white/10 p-4">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe how you're feeling..."
                className="flex-1 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-glow transition disabled:cursor-not-allowed disabled:opacity-40 hover:from-indigo-400 hover:to-indigo-500"
              >
                <IconSend className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* RIGHT: Clinical assessment panel */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 shadow-panel backdrop-blur lg:col-span-3">
            <div className="border-b border-white/10 px-6 py-4">
              <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-slate-400">
                Clinical Assessment Report
              </h2>
            </div>

            <div className="scroll-thin flex-1 overflow-y-auto px-6 py-6">
              {!report ? (
                <EmptyReportState />
              ) : (
                <ReportView report={report} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
 * Sub components
 * ---------------------------------------------------------------------- */

function ChatBubble({ message }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex animate-fade-in ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "rounded-br-md bg-gradient-to-br from-indigo-500 to-indigo-600 text-white"
            : message.error
            ? "rounded-bl-md border border-rose-500/30 bg-rose-500/10 text-rose-200"
            : "rounded-bl-md border border-white/10 bg-white/5 text-slate-200"
        }`}
      >
        {message.text}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex animate-fade-in justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-white/10 bg-white/5 px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-pulse-slow rounded-full bg-slate-400"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

function EmptyReportState() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-white/10 bg-white/5 text-slate-500">
        <IconPulse className="h-7 w-7" />
      </div>
      <p className="max-w-xs text-sm text-slate-400">
        Describe your symptoms in the chat and your clinical assessment will appear here, complete with confidence
        scoring and treatment guidance.
      </p>
    </div>
  );
}

function ReportView({ report }) {
  const severity = report.treatment?.severity || "unknown";
  const styles = SEVERITY_STYLES[severity] || SEVERITY_STYLES.unknown;
  const confidencePct = Math.round(report.prediction.confidence * 100);

  return (
    <div className="animate-slide-up space-y-6">
      {/* Headline prediction card */}
      <div className={`rounded-2xl border bg-white/5 p-5 ring-1 ${styles.ring}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-white">{report.prediction.condition}</h3>
          <span className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${styles.badge}`}>
            {severity} severity
          </span>
        </div>

        <p className="mb-3 text-xs text-slate-400">Model confidence</p>
        <div className="mb-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full ${styles.bar} transition-all duration-700`}
            style={{ width: `${confidencePct}%` }}
          />
        </div>
        <p className="text-right text-xs font-medium text-slate-300">{confidencePct}%</p>

        {report.treatment?.summary && (
          <p className="mt-4 text-sm leading-relaxed text-slate-300">{report.treatment.summary}</p>
        )}
      </div>

      {/* Matched keywords */}
      {report.matched_keywords?.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Detected from your message</p>
          <div className="flex flex-wrap gap-2">
            {report.matched_keywords.map((kw) => (
              <span key={kw} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Alternatives */}
      {report.alternatives?.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Other possibilities</p>
          <div className="space-y-2">
            {report.alternatives.map((alt) => (
              <div key={alt.condition} className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2.5">
                <span className="text-sm text-slate-300">{alt.condition}</span>
                <span className="text-xs text-slate-500">{Math.round(alt.confidence * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended actions */}
      {report.treatment?.recommended_actions?.length > 0 && (
        <Section title="Recommended actions" icon={<IconCheck className="h-4 w-4" />} accent="text-emerald-400">
          <ul className="space-y-2.5">
            {report.treatment.recommended_actions.map((action, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* OTC suggestions */}
      {report.treatment?.otc_suggestions?.length > 0 && (
        <Section title="OTC suggestions" icon={<IconPill className="h-4 w-4" />} accent="text-indigo-400">
          <div className="flex flex-wrap gap-2">
            {report.treatment.otc_suggestions.map((otc) => (
              <span key={otc} className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-xs text-indigo-200">
                {otc}
              </span>
            ))}
          </div>
        </Section>
      )}

      {/* Seek help if */}
      {report.treatment?.seek_help_if?.length > 0 && (
        <Section title="Seek medical help if" icon={<IconAlert className="h-4 w-4" />} accent="text-rose-400">
          <ul className="space-y-2.5">
            {report.treatment.seek_help_if.map((sign, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{sign}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Disclaimer */}
      <p className="border-t border-white/10 pt-4 text-xs italic leading-relaxed text-slate-500">
        {report.disclaimer}
      </p>
    </div>
  );
}

function Section({ title, icon, accent, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className={`mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wide ${accent}`}>
        {icon}
        {title}
      </div>
      {children}
    </div>
  );
}
