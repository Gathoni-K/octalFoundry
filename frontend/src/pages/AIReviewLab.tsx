import { useState, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Upload, Code2, Lightbulb, ChevronRight, Send, Paperclip, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Loader2 } from 'lucide-react'
import { Light as SyntaxHighlighter } from 'react-syntax-highlighter'
import { atomOneDark } from 'react-syntax-highlighter/dist/esm/styles/hljs'
import rust from 'react-syntax-highlighter/dist/esm/languages/hljs/rust'
import { submitSubmission, abandonProblemAttempt, type SupportedLanguage, type SubmitResult } from '../api/submissions'
import { createDiagnosis, type DiagnosisResult } from '../api/diagnosis'

SyntaxHighlighter.registerLanguage('rust', rust)

const LANGUAGES: { value: SupportedLanguage | 'rust'; label: string }[] = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'csharp', label: 'C#' },
]

const ROUTE_CONFIG = {
  correct:        { label: 'Correct!',          color: 'text-teal-500',   bg: 'bg-teal-50 border-teal-200',   icon: CheckCircle2 },
  syntax_error:   { label: 'Syntax Error',       color: 'text-red-500',    bg: 'bg-red-50 border-red-200',     icon: XCircle },
  runtime_error:  { label: 'Runtime Error',      color: 'text-red-500',    bg: 'bg-red-50 border-red-200',     icon: XCircle },
  needs_diagnosis:{ label: 'Needs Review',       color: 'text-orange-500', bg: 'bg-orange-50 border-orange-200', icon: AlertTriangle },
  unparseable:    { label: 'Could Not Parse',    color: 'text-gray-500',   bg: 'bg-gray-50 border-gray-200',   icon: AlertTriangle },
}

type Tab = 'review' | 'lecture'

function AIReviewLab() {
  const [code, setCode] = useState('')
  const [isEditing, setIsEditing] = useState(true)
  const [language, setLanguage] = useState<SupportedLanguage>('javascript')
  const [problemStatement, setProblemStatement] = useState('')
  const [expectedAnswer, setExpectedAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [diagnosing, setDiagnosing] = useState(false)
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisResult | null>(null)
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('review')
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([])

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      setError("Only image files are supported for Math proofs right now.")
      return
    }

    if (!problemStatement.trim() || !expectedAnswer.trim()) {
      setError("Please fill out Problem Statement and Expected Answer before uploading.")
      return
    }

    setSubmitting(true)
    setError(null)
    setResult(null)
    setDiagnosisResult(null)
    setDiagnosisError(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error("You must be logged in to upload.")

      const filePath = `${session.user.id}/${crypto.randomUUID()}-${file.name}`
      
      const { error: uploadError } = await supabase.storage
        .from("math-submissions")
        .upload(filePath, file)

      if (uploadError) throw new Error(uploadError.message)

      const res = await submitSubmission({
        submissionType: 'math',
        sourceImagePath: filePath,
        problemStatement,
        expectedAnswer,
      })
      setResult(res)
      setIsEditing(false)
      if (res.route === 'needs_diagnosis') {
        setDiagnosing(true)
        createDiagnosis(res.submissionId, res.problemAttemptId)
          .then(setDiagnosisResult)
          .catch(() => setDiagnosisError('The deeper explanation could not be generated right now — try again later.'))
          .finally(() => setDiagnosing(false))
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Submission failed.')
    } finally {
      setSubmitting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async () => {
    if (!code.trim() || !problemStatement.trim() || !expectedAnswer.trim()) return
    setSubmitting(true)
    setError(null)
    setResult(null)
    setDiagnosisResult(null)
    setDiagnosisError(null)
    try {
      const res = await submitSubmission({
        submissionType: 'code',
        content: code,
        problemStatement,
        expectedAnswer,
        language,
      })
      setResult(res)
      setIsEditing(false)
      if (res.route === 'needs_diagnosis') {
        setDiagnosing(true)
        createDiagnosis(res.submissionId, res.problemAttemptId)
          .then(setDiagnosisResult)
          .catch(() => setDiagnosisError('The deeper explanation could not be generated right now — try again later.'))
          .finally(() => setDiagnosing(false))
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Submission failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAbandon = async () => {
    if (!result?.problemAttemptId) return
    try {
      await abandonProblemAttempt(result.problemAttemptId)
      setResult(null)
      setCode('')
      setProblemStatement('')
      setExpectedAnswer('')
      setIsEditing(true)
    } catch {
      setError('Failed to abandon attempt.')
    }
  }

  const handleSendChat = () => {
    if (!chatInput.trim()) return
    const question = chatInput
    setChatInput('')
    setChatMessages(prev => [
      ...prev,
      { role: 'user', text: question },
      { role: 'ai', text: 'The AI mentor is not yet connected 2014 this feature is coming soon.' },
    ])
  }

  const routeConfig = result ? ROUTE_CONFIG[result.route] : null

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500">

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-app)]">AI Review Lab</h1>
          <p className="text-xs text-[var(--text-app)]/40 mt-0.5">Submit your code for AI-powered feedback</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={handleFileUpload} />
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={submitting}
            className="flex items-center gap-2 px-4 py-2 border border-[var(--nav-border)] rounded-xl text-sm font-medium text-[var(--text-app)] hover:border-primary/50 transition-colors disabled:opacity-50"
          >
            {submitting ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
            Upload Proof
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <div className="flex flex-col gap-4">

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[var(--text-app)]/50 uppercase tracking-wide">Problem Statement</label>
            <textarea
              value={problemStatement}
              onChange={e => setProblemStatement(e.target.value)}
              placeholder="Describe the problem you're solving..."
              className="w-full text-sm bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl p-3 resize-none outline-none text-[var(--text-app)] placeholder-[var(--text-app)]/30 h-20 focus:border-primary/50 transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-[var(--text-app)]/50 uppercase tracking-wide">Expected Answer / Output</label>
            <input
              type="text"
              value={expectedAnswer}
              onChange={e => setExpectedAnswer(e.target.value)}
              placeholder="What should the correct output be?"
              className="w-full text-sm bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl px-3 py-2.5 outline-none text-[var(--text-app)] placeholder-[var(--text-app)]/30 focus:border-primary/50 transition-colors"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs text-[var(--text-app)]/40 font-medium uppercase tracking-widest">
              <span>Code</span>
              <ChevronRight size={12} />
              <span className="text-primary">{language.toUpperCase()}</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as SupportedLanguage)}
                className="text-xs bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-lg px-2 py-1 text-[var(--text-app)] outline-none cursor-pointer"
              >
                {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="text-xs font-bold text-orange-400 hover:text-orange-300 transition-colors"
              >
                {isEditing ? 'Preview' : 'Edit Code'}
              </button>
            </div>
          </div>

          <div className="bg-gray-950 rounded-2xl overflow-hidden border border-white/10">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Code2 size={14} className="text-orange-400" />
                <span className="text-xs text-white/50 font-mono">solution.{language === 'typescript' ? 'ts' : language === 'javascript' ? 'js' : language === 'python' ? 'py' : language === 'csharp' ? 'cs' : language}</span>
              </div>
              {result && (
                <span className={`text-xs font-bold ${routeConfig?.color}`}>
                  Attempt #{result.attemptNumber}
                </span>
              )}
            </div>
            {isEditing ? (
              <textarea
                value={code}
                onChange={e => setCode(e.target.value)}
                className="w-full bg-gray-950 text-gray-300 font-mono text-sm p-5 outline-none resize-none h-64 leading-relaxed"
                spellCheck={false}
                placeholder="Paste or type your code here..."
              />
            ) : (
              <SyntaxHighlighter
                language={language}
                style={atomOneDark}
                showLineNumbers
                customStyle={{ background: 'transparent', padding: '20px', margin: 0, fontSize: '13px', maxHeight: '280px', overflowY: 'auto' }}
                lineNumberStyle={{ color: 'rgba(255,255,255,0.15)', minWidth: '2em' }}
              >
                {code}
              </SyntaxHighlighter>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
              <XCircle size={13} />
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleSubmit}
              disabled={submitting || !code.trim() || !problemStatement.trim() || !expectedAnswer.trim()}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-bold hover:bg-orange-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {submitting ? 'Submitting...' : 'Submit for Review'}
            </button>
            {result && (
              <button
                onClick={handleAbandon}
                className="flex items-center gap-2 px-4 py-2.5 border border-[var(--nav-border)] rounded-xl text-xs font-bold text-[var(--text-app)]/60 hover:border-red-300 hover:text-red-500 transition-colors"
              >
                <RefreshCw size={13} />
                Abandon & Restart
              </button>
            )}
          </div>

          <div className="flex gap-2">
            {(['review', 'lecture'] as Tab[]).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide transition-colors ${
                  activeTab === tab
                    ? 'bg-primary text-white'
                    : 'bg-[var(--card-bg)] border border-[var(--nav-border)] text-[var(--text-app)]/50 hover:text-primary'
                }`}
              >
                {tab === 'review' ? 'ðŸ“‹ Review' : 'ðŸ“– Lecture Note'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">

          <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-5 shadow-[var(--card-shadow)]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gray-900 rounded-xl flex items-center justify-center">
                  <Code2 size={18} className="text-orange-400" />
                </div>
                <div>
                  <p className="font-bold text-sm text-[var(--text-app)]">Forge AI</p>
                  <p className="text-[10px] uppercase tracking-widest text-[var(--text-app)]/40 font-bold">Code Review Engine</p>
                </div>
              </div>
            </div>

            {result && routeConfig ? (
              <div className={`rounded-xl border p-4 space-y-3 ${routeConfig.bg}`}>
                <div className="flex items-center gap-2">
                  <routeConfig.icon size={16} className={routeConfig.color} />
                  <p className={`font-bold text-sm ${routeConfig.color}`}>{routeConfig.label}</p>
                </div>
                <p className="text-xs text-[var(--text-app)]/70 leading-relaxed">
                  {result.route === 'correct' && 'Your solution is correct. The AI verified it against the expected answer.'}
                  {result.route === 'syntax_error' && 'Your code has a syntax error. Check the structure and try again.'}
                  {result.route === 'runtime_error' && 'Your code ran but produced an error at runtime. Review your logic.'}
                  {result.route === 'needs_diagnosis' && 'Your solution ran without errors but produced the wrong result.'}
                  {result.route === 'unparseable' && 'The submission could not be parsed. Make sure the code is valid.'}
                </p>
                {result.route === 'needs_diagnosis' && (
                  <div className="mt-1 pt-3 border-t border-orange-200">
                    {diagnosing && (
                      <div className="flex items-center gap-2 text-xs text-[var(--text-app)]/50">
                        <Loader2 size={12} className="animate-spin" />
                        Generating deeper diagnosis...
                      </div>
                    )}
                    {diagnosisResult && !diagnosing && (
                      <p className="text-xs text-[var(--text-app)]/80 leading-relaxed">{diagnosisResult.message}</p>
                    )}
                    {diagnosisError && !diagnosing && (
                      <p className="text-xs text-orange-400/80 leading-relaxed">{diagnosisError}</p>
                    )}
                  </div>
                )}
                <p className="text-[10px] text-[var(--text-app)]/40 font-mono">Submission ID: {result.submissionId.slice(0, 8)}â€¦</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <Lightbulb size={22} className="text-primary" />
                </div>
                <p className="text-sm font-semibold text-[var(--text-app)]">Submit your code to get feedback</p>
                <p className="text-xs text-[var(--text-app)]/40">Forge AI will route your submission and diagnose any errors</p>
              </div>
            )}
          </div>

          <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-4 shadow-[var(--card-shadow)]">
            <div className="flex flex-col gap-3 max-h-40 overflow-y-auto mb-3">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`px-3 py-2 rounded-xl text-xs max-w-[80%] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-primary text-white'
                      : 'bg-[var(--bg-app)] border border-[var(--nav-border)] text-[var(--text-app)]'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {chatMessages.length === 0 && (
                <p className="text-xs text-[var(--text-app)]/30 text-center py-4">Ask your mentor a question about the problem...</p>
              )}
            </div>
            <div className="flex items-center gap-2 border-t border-[var(--nav-border)] pt-3">
              <Paperclip size={15} className="text-[var(--text-app)]/30 cursor-pointer hover:text-primary transition-colors" />
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                placeholder="Ask your Senior Mentor a question..."
                className="flex-1 text-xs outline-none bg-transparent text-[var(--text-app)] placeholder-[var(--text-app)]/30"
              />
              <button
                onClick={handleSendChat}
                className="p-2 bg-primary text-white rounded-lg hover:bg-orange-600 transition-colors cursor-pointer"
              >
                <Send size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AIReviewLab

