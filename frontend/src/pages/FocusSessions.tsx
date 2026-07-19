import { useState } from 'react'
import { Upload, GitBranch, Code2, Lightbulb, ChevronRight, Send, Paperclip, RefreshCw, FileText } from 'lucide-react'
import { Light as SyntaxHighlighter } from 'react-syntax-highlighter'
import { atomOneDark } from 'react-syntax-highlighter/dist/esm/styles/hljs'
import rust from 'react-syntax-highlighter/dist/esm/languages/hljs/rust'

SyntaxHighlighter.registerLanguage('rust', rust)

const defaultCode = `pub async fn orchestrate_tasks(
  &self,
  tasks: Vec<Task>
) -> Result<(), Error> {
  // Initialize the queue with concurrency limits
  let semaphore = Arc::new(Semaphore::new(10));

  for task in tasks {
    let permit = semaphore.clone().acquire_owned().await?;
    tokio::spawn(async move {
      // Task execution logic here
      task.execute().await;
      drop(permit);
    });
  }
  Ok(())
}`

const mockFeedback = {
  main: `Solid start on the concurrency model. Your intuition about the Semaphore is spot on — it's the standard way to backpressure async workers.

Regarding your lifetime concern: Since you're using tokio::spawn, the runtime requires the closure to be 'static. This means any data moved into the closure (like task) must be owned by it.`,
  insight: `"In production, consider using FuturesUnordered instead of spawning inside a loop for better error propagation back to the caller."`,
  sources: ['Documentation: Select! Macro', 'Code Example: Backpressure']
}

const socraticQuestions = [
  "What do you think happens to the semaphore permit when the spawned task panics?",
  "If tasks is very large, what memory implications does spawning all tasks immediately have?",
  "What would happen if you removed the drop(permit) line?",
  "How does Arc::clone differ from cloning the actual Semaphore?",
]

type Tab = 'review' | 'lecture'
type Language = 'rust' | 'javascript' | 'typescript' | 'python'

function AIReviewLab() {
  const [code, setCode] = useState(defaultCode)
  const [isEditing, setIsEditing] = useState(false)
  const [language, setLanguage] = useState<Language>('rust')
  const [hypothesis, setHypothesis] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [activeTab, setActiveTab] = useState<Tab>('review')
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([])

  const handleSubmitHypothesis = () => {
    if (!hypothesis.trim()) return
    setSubmitted(true)
  }

  const handleSendChat = () => {
    if (!chatInput.trim()) return
    const question = chatInput
    setChatInput('')
    setChatMessages(prev => [
      ...prev,
      { role: 'user', text: question },
      { role: 'ai', text: socraticQuestions[Math.floor(Math.random() * socraticQuestions.length)] }
    ])
  }

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500">

      {/* Top bar */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-app)]">AI Review Lab</h1>
          <p className="text-xs text-[var(--text-app)]/40 mt-0.5">Project: Async Task Orchestrator</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-[var(--nav-border)] rounded-xl text-sm font-medium text-[var(--text-app)] hover:border-primary/50 transition-colors">
            <Upload size={15} />
            Upload Proof
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-[var(--text-app)] text-[var(--bg-app)] rounded-xl text-sm font-bold hover:opacity-80 transition-opacity">
            <GitBranch size={15} />
            Import from GitHub
          </button>
          <div className="flex items-center gap-2 text-xs font-medium text-teal-500">
            <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></span>
            Senior Dev Online
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT — Code + Hypothesis */}
        <div className="flex flex-col gap-4">

          {/* Breadcrumb */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs text-[var(--text-app)]/40 font-medium uppercase tracking-widest">
              <span>SRC</span>
              <ChevronRight size={12} />
              <span>SERVICES</span>
              <ChevronRight size={12} />
              <span className="text-primary">SCHEDULER.RS</span>
            </div>

            {/* Language selector */}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="text-xs bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-lg px-2 py-1 text-[var(--text-app)] outline-none cursor-pointer"
            >
              <option value="rust">Rust</option>
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="python">Python</option>
            </select>
          </div>

          {/* Code block */}
          <div className="bg-gray-950 rounded-2xl overflow-hidden border border-white/10">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Code2 size={14} className="text-orange-400" />
                <span className="text-xs text-white/50 font-mono">scheduler.rs</span>
              </div>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="text-xs font-bold text-orange-400 hover:text-orange-300 transition-colors"
              >
                {isEditing ? 'Preview' : 'Edit Code'}
              </button>
            </div>

            {isEditing ? (
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full bg-gray-950 text-gray-300 font-mono text-sm p-5 outline-none resize-none h-72 leading-relaxed"
                spellCheck={false}
                placeholder="Paste or type your code here..."
              />
            ) : (
              <SyntaxHighlighter
                language={language}
                style={atomOneDark}
                showLineNumbers
                customStyle={{
                  background: 'transparent',
                  padding: '20px',
                  margin: 0,
                  fontSize: '13px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                }}
                lineNumberStyle={{ color: 'rgba(255,255,255,0.15)', minWidth: '2em' }}
              >
                {code}
              </SyntaxHighlighter>
            )}
          </div>

          {/* Student Hypothesis */}
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb size={16} className="text-orange-500" />
              <h3 className="font-bold text-orange-700 text-sm">Student Hypothesis</h3>
            </div>
            {submitted ? (
              <div className="space-y-3">
                <p className="text-sm text-orange-800">{hypothesis}</p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="flex items-center gap-1 text-xs text-orange-500 font-bold hover:underline"
                >
                  <RefreshCw size={12} />
                  Edit hypothesis
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <textarea
                  value={hypothesis}
                  onChange={(e) => setHypothesis(e.target.value)}
                  placeholder="Write what you think this code does, what problems it might have, and why..."
                  className="w-full text-sm bg-white/60 border border-orange-200 rounded-xl p-3 resize-none outline-none text-orange-900 placeholder-orange-300 h-24"
                />
                <button
                  onClick={handleSubmitHypothesis}
                  disabled={!hypothesis.trim()}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-xs font-bold hover:bg-orange-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Submit Hypothesis
                </button>
              </div>
            )}
          </div>

          {/* Tab bar */}
          <div className="flex gap-2">
            {(['review', 'lecture'] as Tab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wide transition-colors ${
                  activeTab === tab
                    ? 'bg-primary text-white'
                    : 'bg-[var(--card-bg)] border border-[var(--nav-border)] text-[var(--text-app)]/50 hover:text-primary'
                }`}
              >
                {tab === 'review' ? '📋 Review' : '📖 Lecture Note'}
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT — AI Feedback */}
        <div className="flex flex-col gap-4">

          {/* Forge AI panel */}
          <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-5 shadow-[var(--card-shadow)]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gray-900 rounded-xl flex items-center justify-center">
                  <Code2 size={18} className="text-orange-400" />
                </div>
                <div>
                  <p className="font-bold text-sm text-[var(--text-app)]">Forge AI</p>
                  <p className="text-[10px] uppercase tracking-widest text-[var(--text-app)]/40 font-bold">Senior Infrastructure Engineer Mode</p>
                </div>
              </div>
              <button className="text-[var(--text-app)]/30 hover:text-[var(--text-app)] transition-colors">•••</button>
            </div>

            {submitted ? (
              <div className="space-y-4">
                <p className="text-sm text-[var(--text-app)] leading-relaxed whitespace-pre-line">
                  {mockFeedback.main}
                </p>

                <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-orange-500 mb-2">⚡ Pro Architect Insight</p>
                  <p className="text-xs text-orange-700 italic leading-relaxed">{mockFeedback.insight}</p>
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {mockFeedback.sources.map((s, i) => (
                      <span key={i} className="text-[10px] font-bold text-orange-500 underline cursor-pointer hover:text-orange-700">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[var(--text-app)]/50 uppercase tracking-wide">Grounding Questions</p>
                  {socraticQuestions.slice(0, 2).map((q, i) => (
                    <div key={i} className="flex items-start gap-2 p-3 bg-[var(--bg-app)] rounded-xl border border-[var(--nav-border)]">
                      <span className="text-primary font-bold text-xs mt-0.5">Q{i + 1}</span>
                      <p className="text-xs text-[var(--text-app)]/70 leading-relaxed">{q}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <Lightbulb size={22} className="text-primary" />
                </div>
                <p className="text-sm font-semibold text-[var(--text-app)]">Submit your hypothesis first</p>
                <p className="text-xs text-[var(--text-app)]/40">Forge AI will review your thinking and provide Socratic feedback</p>
              </div>
            )}
          </div>

          {/* Chat */}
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
            </div>
            <div className="flex items-center gap-2 border-t border-[var(--nav-border)] pt-3">
              <Paperclip size={15} className="text-[var(--text-app)]/30 cursor-pointer hover:text-primary transition-colors" />
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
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

          {/* Action buttons */}
          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-4 py-2.5 border border-[var(--nav-border)] rounded-xl text-xs font-bold text-[var(--text-app)]/60 hover:border-primary/50 hover:text-primary transition-colors">
              <RefreshCw size={13} />
              Rewrite My Code
            </button>
            <button className="flex items-center gap-2 px-4 py-2.5 border border-[var(--nav-border)] rounded-xl text-xs font-bold text-[var(--text-app)]/60 hover:border-primary/50 hover:text-primary transition-colors">
              <FileText size={13} />
              Generate Technical Summary
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AIReviewLab