import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Lightbulb,
  Loader2,
  Paperclip,
  RefreshCw,
  Send,
  Upload,
  XCircle,
} from "lucide-react";
import { Light as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomOneDark } from "react-syntax-highlighter/dist/esm/styles/hljs";
import { submitSubmission, abandonProblemAttempt, type SupportedLanguage, type SubmitResult } from "../api/submissions";
import { createDiagnosis, type DiagnosisResult } from "../api/diagnosis";
import { getActiveRoadmap, getMilestones, type Milestone } from "../api/roadmap";
import { getMyTimetableEntries } from "../api/timetable";
import { supabase } from "../lib/supabaseClient";
import { apiClient } from "../lib/apiClient";
import ModeToggle, { type FocusMode } from "../components/ModeToggle";
import UploadDropzone from "../components/UploadDropzone";
import OttoAvatar from "../components/OttoAvatar";
import { useBusyStore } from "../store/useBusyStore";

const LANGUAGES: { value: SupportedLanguage; label: string }[] = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "c", label: "C" },
  { value: "csharp", label: "C#" },
];

const ROUTE_CONFIG = {
  correct: {
    label: "Correct!",
    color: "text-emerald-700 dark:text-emerald-400",
    bg: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800/60",
    divider: "border-emerald-200 dark:border-emerald-800/60",
    icon: CheckCircle2,
  },
  syntax_error: {
    label: "Syntax Error",
    color: "text-rose-700 dark:text-rose-400",
    bg: "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800/60",
    divider: "border-rose-200 dark:border-rose-800/60",
    icon: XCircle,
  },
  runtime_error: {
    label: "Runtime Error",
    color: "text-rose-700 dark:text-rose-400",
    bg: "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800/60",
    divider: "border-rose-200 dark:border-rose-800/60",
    icon: XCircle,
  },
  needs_diagnosis: {
    label: "Needs Review",
    color: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800/60",
    divider: "border-amber-200 dark:border-amber-800/60",
    icon: AlertTriangle,
  },
  unparseable: {
    label: "Could Not Parse",
    color: "text-slate-700 dark:text-slate-300",
    bg: "bg-slate-100 border-slate-200 dark:bg-slate-900/60 dark:border-slate-800",
    divider: "border-slate-200 dark:border-slate-800",
    icon: AlertTriangle,
  },
  processing: {
    label: "Processing",
    color: "text-primary",
    bg: "bg-primary/10 border-primary/20 dark:bg-primary/20 dark:border-primary/40",
    divider: "border-primary/20 dark:border-primary/40",
    icon: Loader2,
  },
} as const;

type ChatMessage = { role: "user" | "ai"; text: string };

function useFocusMode() {
  const [mode, setMode] = useState<FocusMode>(() => {
    const saved = localStorage.getItem("focus-session-mode");
    return saved === "math" || saved === "code" ? saved : "code";
  });

  const changeMode = (nextMode: FocusMode) => {
    setMode(nextMode);
    localStorage.setItem("focus-session-mode", nextMode);
  };

  return { mode, changeMode };
}

function FeedbackPanel({
  result,
  diagnosing,
  diagnosisResult,
  diagnosisError,
  title,
}: {
  result: SubmitResult | null;
  diagnosing: boolean;
  diagnosisResult: DiagnosisResult | null;
  diagnosisError: string | null;
  title: string;
}) {
  const routeConfig = result ? ROUTE_CONFIG[result.route as keyof typeof ROUTE_CONFIG] : null;
  return (
    <section className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-4 sm:p-5 shadow-[var(--card-shadow)]">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-900 shrink-0">
          <Lightbulb size={18} className="text-orange-400" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-bold text-[var(--text-app)]">OttoAI</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-app)]/40">{title}</p>
        </div>
      </div>
      {result && routeConfig ? (
        <div className={`rounded-xl border p-3.5 sm:p-4 ${routeConfig.bg}`}>
          <div className="flex items-center gap-2">
            <routeConfig.icon size={16} className={routeConfig.color} aria-hidden="true" />
            <p className={`text-sm font-bold ${routeConfig.color}`}>{routeConfig.label}</p>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {result.route === "correct" && "Your work is correct. OttoAI verified the submission."}
            {result.route === "syntax_error" && "Check the structure and syntax, then submit again."}
            {result.route === "runtime_error" && "Your code ran into an error at runtime. Review the logic."}
            {result.route === "needs_diagnosis" && "OttoAI found something worth reviewing more closely."}
            {result.route === "unparseable" && "The submission could not be parsed."}
          </p>
          {result.route === "needs_diagnosis" && (
            <div className={`mt-3 border-t ${routeConfig.divider} pt-3`}>
              {diagnosing && (
                <p className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Loader2 size={12} className="animate-spin text-amber-600 dark:text-amber-400" />
                  Generating deeper diagnosis...
                </p>
              )}
              {diagnosisResult && !diagnosing && (
                <p className="text-xs font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                  {diagnosisResult.message}
                </p>
              )}
              {diagnosisError && !diagnosing && (
                <p className="text-xs leading-relaxed text-red-600 dark:text-red-400">
                  {diagnosisError}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 py-8 sm:py-10 text-center">
          <p className="text-sm font-semibold text-[var(--text-app)]">Submit your work to get feedback</p>
          <p className="text-xs text-[var(--text-app)]/50">Submit your work to get automated step-by-step review and diagnosis.</p>
        </div>
      )}
    </section>
  );
}

function ChatPanel({
  messages,
  input,
  onInput,
  onSend,
  loading,
  chatEndRef,
}: {
  messages: ChatMessage[];
  input: string;
  onInput: (value: string) => void;
  onSend: () => void;
  loading?: boolean;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <section className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-3.5 sm:p-4 shadow-[var(--card-shadow)]">
      <div className="mb-3 flex items-center justify-between border-b border-[var(--nav-border)] pb-3">
        <div className="flex items-center gap-2">
          <OttoAvatar size="sm" aria-hidden="true" />
          <span className="text-xs font-bold text-[var(--text-app)]">OttoAI Chat</span>
        </div>
      </div>

      <div className="mb-3 flex max-h-56 flex-col gap-3 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center px-2">
            <div className="mb-2">
              <OttoAvatar size="md" />
            </div>
            <p className="text-xs font-semibold text-[var(--text-app)]">
              OttoAI is ready to help
            </p>
            <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[var(--text-app)]/55">
              Submit your work above to start chatting with OttoAI about your results.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div key={`${message.role}-${message.text}`} className={`flex ${message.role === "user" ? "justify-end" : "justify-start gap-1.5"}`}>
              {message.role === "ai" && <OttoAvatar size="sm" className="mt-0.5 self-start" />}
              <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs leading-relaxed break-words ${message.role === "user" ? "bg-primary text-white" : "border border-[var(--nav-border)] bg-[var(--bg-app)] text-[var(--text-app)]"}`}>
                {message.text}
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--nav-border)] bg-[var(--bg-app)] px-3 py-2">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60 [animation-delay:0ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60 [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60 [animation-delay:300ms]" />
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="flex items-center gap-2 border-t border-[var(--nav-border)] pt-3">
        <Paperclip size={15} className="text-[var(--text-app)]/30 shrink-0" aria-hidden="true" />
        <input
          value={input}
          onChange={(event) => onInput(event.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !loading) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder="Ask OttoAI a follow-up question..."
          className="min-w-0 flex-1 bg-transparent text-base md:text-xs text-[var(--text-app)] outline-none placeholder:text-[var(--text-app)]/40"
          aria-label="Chat with OttoAI"
        />
        <button
          type="button"
          onClick={onSend}
          disabled={loading || !input.trim()}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-primary text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed hover:bg-orange-600 active:scale-95"
          aria-label="Send message"
        >
          {loading ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Send size={14} aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}

function AIReviewLab() {
  const { mode, changeMode } = useFocusMode();
  const [code, setCode] = useState("");
  const [isEditing, setIsEditing] = useState(true);
  const [language, setLanguage] = useState<SupportedLanguage>("javascript");
  const [problemStatement, setProblemStatement] = useState("");
  const [expectedAnswer, setExpectedAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisResult | null>(null);
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Roadmap & Milestone state for contextualized math submissions
  const [topic, setTopic] = useState("");
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [timetableUnits, setTimetableUnits] = useState<string[]>([]);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>("");
  const [loadingMilestones, setLoadingMilestones] = useState(false);
  const [roadmapTopic, setRoadmapTopic] = useState<string | null>(null);

  useEffect(() => {
    if (mode) {
      setError(null);
    }
  }, [mode]);

  useEffect(() => {
    setLoadingMilestones(true);
    Promise.all([
      getMyTimetableEntries().catch(() => []),
      getActiveRoadmap("academic", true).catch(() => null),
    ])
      .then(async ([entries, rm]) => {
        const distinctUnits = Array.from(
          new Set(entries.map((e) => e.unitName?.trim()).filter((u): u is string => Boolean(u)))
        );
        setTimetableUnits(distinctUnits);

        if (rm) {
          setRoadmapTopic(rm.topic);
          const list = rm.milestones && rm.milestones.length > 0
            ? rm.milestones
            : await getMilestones(rm.id);
          setMilestones(list);
        } else {
          setMilestones([]);
          setRoadmapTopic(null);
        }

        if (distinctUnits.length > 0) {
          setTopic(distinctUnits[0]);
        } else {
          setTopic("General Mathematics");
        }
      })
      .finally(() => setLoadingMilestones(false));
  }, []);

  useEffect(() => {
    if (chatMessages.length > 0 || chatLoading) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages.length, chatLoading]);

  const setBusy = useBusyStore((state) => state.setBusy);
  const hasActiveFocusWork =
    submitting ||
    diagnosing ||
    chatLoading ||
    code.trim().length > 0 ||
    problemStatement.trim().length > 0 ||
    chatInput.trim().length > 0;

  useEffect(() => {
    setBusy("focus-session", hasActiveFocusWork);
    return () => setBusy("focus-session", false);
  }, [hasActiveFocusWork, setBusy]);

  const beginDiagnosis = (submission: SubmitResult) => {
    if (submission.route !== "needs_diagnosis") return;
    setDiagnosing(true);
    createDiagnosis(submission.submissionId, submission.problemAttemptId)
      .then((res) => {
        setDiagnosisResult(res);
        setChatMessages((msgs) => [
          ...msgs,
          { role: "ai", text: res.message },
        ]);
      })
      .catch(() => setDiagnosisError("The deeper explanation could not be generated right now, try again later."))
      .finally(() => setDiagnosing(false));
  };

  const submitCode = async () => {
    if (!code.trim()) {
      setError("Add some code before submitting.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setResult(null);
    setDiagnosisResult(null);
    setDiagnosisError(null);
    try {
      const submission = await submitSubmission({ submissionType: "code", content: code, problemStatement: problemStatement || undefined, expectedAnswer: expectedAnswer || undefined, language });
      setResult(submission);
      setIsEditing(false);
      beginDiagnosis(submission);
    } catch (submissionError: unknown) {
      const msg = submissionError instanceof Error ? submissionError.message : "Submission failed.";
      setError(`Upload failed: ${msg} (Check network or Cloudflare keys)`);
    } finally {
      setSubmitting(false);
    }
  };

  const submitMath = async (files: File[]) => {
    const file = files[0];
    if (!file || !file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    const activeTopic = topic.trim() || (milestones[0]?.title ?? "General Mathematics");
    setSubmitting(true);
    setError(null);
    setResult(null);
    setDiagnosisResult(null);
    setDiagnosisError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("You must be logged in to upload.");
      const filePath = `${session.user.id}/${crypto.randomUUID()}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from("math-submissions").upload(filePath, file);
      if (uploadError) throw new Error(uploadError.message);

      const matchedMilestone = milestones.find(
        (m) => m.title.trim().toLowerCase() === activeTopic.toLowerCase() || m.id === selectedMilestoneId
      );
      const problemStatement = matchedMilestone
        ? `${matchedMilestone.title}: ${matchedMilestone.description}`
        : activeTopic;

      const submission = await submitSubmission({
        submissionType: "math",
        milestoneId: matchedMilestone ? matchedMilestone.id : undefined,
        sourceImagePath: filePath,
        problemStatement,
        expectedAnswer: "0",
      });
      setResult(submission);
      beginDiagnosis(submission);
      setChatMessages([
        {
          role: "ai",
          text: `Your work for "${topic.trim()}" has been submitted. I’m reviewing the steps now.`,
        },
      ]);
    } catch (submissionError: unknown) {
      const msg = submissionError instanceof Error ? submissionError.message : "Submission failed.";
      setError(`Upload failed: ${msg} (Check network or Cloudflare keys)`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAbandon = async () => {
    if (!result) return;
    try {
      await abandonProblemAttempt(result.problemAttemptId);
      setResult(null);
      setCode("");
      setProblemStatement("");
      setExpectedAnswer("");
      setIsEditing(true);
      setChatMessages([]);
    } catch {
      setError("Failed to abandon attempt.");
    }
  };

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const question = chatInput.trim();
    setChatInput("");
    setChatMessages((msgs) => [...msgs, { role: "user", text: question }]);
    setChatLoading(true);
    try {
      const response = await apiClient.post<{ reply: string }>("/api/diagnosis/chat", {
        message: question,
        problemStatement: problemStatement || undefined,
        diagnosis: diagnosisResult?.message || undefined,
        history: chatMessages.slice(-10),
      });
      setChatMessages((msgs) => [...msgs, { role: "ai", text: response.reply }]);
    } catch {
      setChatMessages((msgs) => [
        ...msgs,
        { role: "ai", text: "Sorry, I couldn't reach OttoAI right now. Please try again." },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-app)]">Focus Sessions</h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-app)]/55">Choose how you want to work with OttoAI, our AI.</p>
        </div>
        <ModeToggle mode={mode} onChange={changeMode} />
      </header>

      {mode === "math" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <section className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-4 sm:p-6 shadow-[var(--card-shadow)] space-y-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--text-app)]">Submit Your Work</h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--text-app)]/55">Upload a clear photo of your handwritten math steps for review.</p>
            </div>

            {/* Topic Input Field */}
            <div className="space-y-2 p-4 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)]">
              <label htmlFor="math-topic-input" className="text-xs font-bold text-[var(--text-app)] flex items-center justify-between">
                <span>Learning Topic <span className="text-primary">*</span></span>
                {roadmapTopic && (
                  <span className="text-[11px] font-medium text-[var(--text-app)]/50 truncate max-w-[200px]" title={roadmapTopic}>
                    {roadmapTopic}
                  </span>
                )}
              </label>

              <div className="relative">
                <select
                  id="math-topic-input"
                  value={topic}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTopic(val);
                    const matched = milestones.find(
                      (m) => m.title.trim().toLowerCase() === val.trim().toLowerCase()
                    );
                    setSelectedMilestoneId(matched ? matched.id : "");
                    if (error) setError(null);
                  }}
                  className="w-full px-3 py-2.5 text-sm rounded-lg bg-[var(--card-bg)] border border-[var(--nav-border)] text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary min-h-[44px] transition"
                >
                  {timetableUnits.length > 0 ? (
                    timetableUnits.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))
                  ) : milestones.length > 0 ? (
                    milestones.map((m) => (
                      <option key={m.id} value={m.title}>
                        {m.title}
                      </option>
                    ))
                  ) : (
                    <option value="General Mathematics">General Mathematics</option>
                  )}
                </select>
              </div>

              {loadingMilestones && (
                <div className="flex items-center gap-2 text-xs text-[var(--text-app)]/60 py-1">
                  <Loader2 size={12} className="animate-spin text-primary" />
                  <span>Loading curriculum suggestions...</span>
                </div>
              )}
            </div>

            <UploadDropzone
              disabled={submitting}
              onSubmit={submitMath}
              submitting={submitting}
              submitLabel="Submit for AI Review"
            />
            {error && <p className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"><XCircle size={14} />{error}</p>}
          </section>
          <div className="flex flex-col gap-4 min-w-0">
            <FeedbackPanel result={result} diagnosing={diagnosing} diagnosisResult={diagnosisResult} diagnosisError={diagnosisError} title="Math Review" />
            <ChatPanel messages={chatMessages} input={chatInput} onInput={setChatInput} onSend={sendChat} loading={chatLoading} chatEndRef={chatEndRef} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-4 min-w-0">
            <section className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-4 sm:p-5 shadow-[var(--card-shadow)]">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[var(--text-app)]">Submit Code for Review</h2>
                  <p className="mt-1 text-xs text-[var(--text-app)]/50">Problem details and expected output are optional.</p>
                </div>
                <Upload size={19} className="text-primary shrink-0" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={submitCode}
                disabled={submitting || !code.trim()}
                className="mb-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                {submitting ? "Submitting..." : "Submit Code for Review"}
              </button>
              <div className="flex flex-col gap-2">
                <label htmlFor="code-problem-statement" className="text-xs font-bold uppercase tracking-wide text-[var(--text-app)]/50">Problem Statement <span className="font-normal normal-case">(optional)</span></label>
                <textarea
                  id="code-problem-statement"
                  value={problemStatement}
                  onChange={(event) => setProblemStatement(event.target.value)}
                  placeholder="Describe the problem you're solving..."
                  className="h-20 w-full resize-none rounded-xl border border-[var(--nav-border)] bg-[var(--bg-app)] p-3 text-base md:text-sm text-[var(--text-app)] outline-none placeholder:text-[var(--text-app)]/40 focus:border-primary/50"
                />
              </div>
              <div className="mt-3 flex flex-col gap-2">
                <label htmlFor="code-expected-output" className="text-xs font-bold uppercase tracking-wide text-[var(--text-app)]/50">Expected Output <span className="font-normal normal-case">(optional)</span></label>
                <input
                  id="code-expected-output"
                  value={expectedAnswer}
                  onChange={(event) => setExpectedAnswer(event.target.value)}
                  placeholder="What should the correct output be?"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--nav-border)] bg-[var(--bg-app)] px-3 py-2.5 text-base md:text-sm text-[var(--text-app)] outline-none placeholder:text-[var(--text-app)]/40 focus:border-primary/50"
                />
              </div>
              <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-gray-950">
                <div className="flex items-center justify-between border-b border-white/10 px-3 sm:px-4 py-2.5 sm:py-3 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Code2 size={15} className="text-orange-400 shrink-0" />
                    <span className="font-mono text-xs text-white/60 truncate">solution.{language === "typescript" ? "ts" : language === "javascript" ? "js" : language}</span>
                  </div>
                  <select
                    value={language}
                    onChange={(event) => setLanguage(event.target.value as SupportedLanguage)}
                    className="rounded-lg bg-gray-900 px-2.5 py-1.5 min-h-[44px] text-base md:text-xs text-white outline-none shrink-0 cursor-pointer"
                    aria-label="Select programming language"
                  >
                    {LANGUAGES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div className="w-full overflow-x-auto">
                  {isEditing ? (
                    <textarea
                      value={code}
                      onChange={(event) => setCode(event.target.value)}
                      className="h-64 w-full resize-none bg-gray-950 p-3 sm:p-5 font-mono text-base md:text-sm leading-relaxed text-gray-300 outline-none overflow-x-auto"
                      spellCheck={false}
                      placeholder="Paste or type your code here..."
                    />
                  ) : (
                    <SyntaxHighlighter
                      language={language}
                      style={atomOneDark}
                      showLineNumbers
                      customStyle={{
                        background: "transparent",
                        padding: "16px",
                        margin: 0,
                        fontSize: "13px",
                        maxHeight: "280px",
                        overflowY: "auto",
                        overflowX: "auto",
                      }}
                    >
                      {code}
                    </SyntaxHighlighter>
                  )}
                </div>
              </div>
            </section>
            {error && <p className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"><XCircle size={14} />{error}</p>}
            {result && (
              <button
                type="button"
                onClick={handleAbandon}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--nav-border)] px-4 py-2.5 text-xs font-bold text-[var(--text-app)]/70 hover:border-red-300 hover:text-red-500 active:bg-red-500/5 transition-colors"
              >
                <RefreshCw size={14} />
                Abandon & Restart
              </button>
            )}
          </div>
          <div className="flex flex-col gap-4 min-w-0">
            <FeedbackPanel result={result} diagnosing={diagnosing} diagnosisResult={diagnosisResult} diagnosisError={diagnosisError} title="Code Review Engine" />
            <ChatPanel messages={chatMessages} input={chatInput} onInput={setChatInput} onSend={sendChat} loading={chatLoading} chatEndRef={chatEndRef} />
          </div>
        </div>
      )}
    </div>
  );
}

export default AIReviewLab;
