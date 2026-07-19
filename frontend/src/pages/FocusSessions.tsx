import {
  ChevronRight,
  Brain,
  FileText,
  Terminal,
  Zap,
  MoreHorizontal,
  Lightbulb,
  ExternalLink,
  Paperclip,
  Send,
  Wand2,
  FileJson2,
} from 'lucide-react';

export default function AIReviewLab() {
  return (
    <div
      className="flex-1 p-3 min-h-screen font-sans transition-colors duration-300"
      style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-app)' }}
    >
      {/* Main Two-Column Workflow Section */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Code Editor & Student Workspace */}
        <div className="xl:col-span-7 space-y-6">
          {/* Code Viewer */}
          <div className="rounded-xl shadow-md overflow-hidden border border-slate-800 bg-slate-900">
            {/* Breadcrumb Header */}
            <div className="flex items-center gap-1.5 px-4 py-3 bg-slate-950 text-xs font-mono tracking-wider text-slate-400 uppercase border-b border-slate-800">
              <span>src</span>
              <ChevronRight className="w-3 h-3 text-slate-600" />
              <span>services</span>
              <ChevronRight className="w-3 h-3 text-slate-600" />
              <span className="text-amber-400 font-bold lowercase">
                scheduler.rs
              </span>
            </div>

            <div className="p-4 overflow-x-auto font-mono text-sm leading-relaxed text-slate-300">
              <pre>
                {`pub async fn orchestrate_tasks(
    &self, 
    tasks: Vec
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
}`}
              </pre>
            </div>
          </div>

          <div className="rounded-xl p-5 transition-colors duration-300 bg-black/5 border-l-2 border-amber-500">
            <div className="flex items-center gap-2 mb-3  opacity-70">
              <Brain size={15} className=" text-indigo-500" />

              <h2 className="text-xs font-bold tracking-wider uppercase">
                Student Hypothesis
              </h2>
            </div>
            <p className="text-sm leading-relaxed opacity-90">
              Implementing the Semaphore should prevent the system from hitting
              the OS file descriptor limit during heavy I/O spikes. However, I'm
              worried about the lifetime of the task within the{' '}
              <code className="bg-black/10 dark:bg-white/10 text-pink-600 dark:text-pink-400 px-1 py-0.5 rounded text-xs font-mono">
                tokio::spawn
              </code>{' '}
              block if the parent function returns early.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 ">
            <div
              className="flex items-start gap-3 p-2.5  bg-black/5 hover:bg-black/5 dark:hover:bg-white/5 transition"
              style={{ borderColor: 'var(--nav-border)' }}
            >
              <FileText className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-tight opacity-50">
                  Reference
                </h4>
                <p className="text-sm font-semibold">Tokio Concurrency Docs</p>
                <p className="text-xs opacity-60">
                  Page 42: Semaphores & Permits
                </p>
              </div>
            </div>

            <div
              className="flex items-start gap-3 p-2.5  bg-black/5 hover:bg-black/5 dark:hover:bg-white/5 transition"
              style={{ borderColor: 'var(--nav-border)' }}
            >
              <FileText className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-tight opacity-50">
                  Lecture Note
                </h4>
                <p className="text-sm font-semibold">Week 5: Async Patterns</p>
                <p className="text-xs font-medium text-amber-500">
                  Personal highlights on Line 12
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-5 space-y-6 ">
          <div className="rounded-xl overflow-auto flex flex-col transition-colors duration-300">
            <div>
              <div className="p-5 space-y-5 text-sm leading-relaxed bg-black/1">
                <div className="flex items-center justify-between px-5 py-4 sticky top-0 ">
                  <div className="flex items-center gap-3 ">
                    <div
                      className="p-2 rounded-lg text-white"
                      style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                      <Terminal className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-sm leading-none">
                          Forge AI
                        </h3>
                        <Zap
                          className="w-3.5 h-3.5 fill-current"
                          style={{ color: 'var(--color-primary)' }}
                        />
                      </div>
                      <span
                        className="text-[10px] font-bold tracking-wider uppercase"
                        style={{ color: 'var(--color-primary)' }}
                      >
                        Senior Infrastructure Engineer Mode
                      </span>
                    </div>
                  </div>
                  <button className="opacity-50 hover:opacity-100 transition">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                </div>
                <hr />
                <div className="border-l-2 border-amber-500 px-5 rounded-lg">
                  <p>
                    Solid start on the concurrency model. Your intuition about
                    the <strong className="font-bold">Semaphore</strong> is spot
                    on—it’s the standard way to backpressure async workers.
                  </p>
                  <p>
                    Regarding your lifetime concern: Since you're using{' '}
                    <code className="bg-black/10 dark:bg-white/10 px-1 py-0.5 rounded font-mono text-xs">
                      tokio::spawn
                    </code>
                    , the runtime requires the closure to be{' '}
                    <code className="bg-black/10 dark:bg-white/10 px-1 py-0.5 rounded font-mono text-xs">
                      'static
                    </code>
                    . This means any data moved into the closure (like{' '}
                    <code className="bg-black/10 dark:bg-white/10 px-1 py-0.5 rounded font-mono text-xs">
                      task
                    </code>
                    ) must be owned by it.
                  </p>
                </div>

                {/* Architect */}
                <div className="border rounded-xl p-4 mt-2 bg-amber-500/10 border-amber-500/30">
                  <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider mb-1.5 text-amber-500">
                    <Lightbulb className="w-4 h-4 fill-current" />
                    Pro Architect Insight
                  </div>
                  <p className="italic opacity-90">
                    "In production, consider using{' '}
                    <span className="font-semibold">FuturesUnordered</span>{' '}
                    instead of spawning inside a loop for better error
                    propagation back to the caller."
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 pt-2.5 border-t border-amber-500/20 font-mono text-xs">
                    <a
                      href="#doc-select"
                      className="text-amber-500 hover:underline flex items-center gap-1"
                    >
                      Documentation: Select! Macro
                    </a>
                    <a
                      href="#code-backpressure"
                      className="text-amber-500 hover:underline flex items-center gap-1"
                    >
                      Code Example: Backpressure
                    </a>
                  </div>
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider opacity-40 mb-2.5">
                  Grounding Sources
                </h4>

                <div className="pt-2">
                  <div className="space-y-2">
                    <div
                      className="flex items-center justify-between p-2.5 border rounded-lg"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--nav-border)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold opacity-40">#1</span>
                        <div>
                          <p className="text-xs font-semibold">
                            Uploaded: scheduler.rs
                          </p>
                          <p className="text-[11px] opacity-50">
                            Analyzing Line 1-15
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-40" />
                    </div>

                    <div
                      className="flex items-center justify-between p-2.5 border rounded-lg"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--nav-border)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold opacity-40">#2</span>
                        <div>
                          <p className="text-xs font-semibold">
                            Foundry Repo: Async Best Practices
                          </p>
                          <p className="text-[11px] opacity-50">
                            Internal Wiki Resource
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-40" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4  space-y-3 bg-bg-app">
              <div
                className="relative flex items-center  transition "
                style={{
                  backgroundColor: 'var(--card-bg)',
                  borderColor: 'var(--nav-border)',
                }}
              >
                <input
                  type="text"
                  placeholder="Ask your Senior Mentor a question..."
                  className="w-full pl-4 pr-24 py-5 bg-black/4 rounded-lg text-sm placeholder-slate-400 outline-none"
                  style={{ color: 'var(--text-app)' }}
                />
                <div className="absolute right-2 flex items-center gap-1.5">
                  <button className="p-1.5 opacity-50 hover:opacity-100 rounded-lg transition">
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <button
                    className="p-1.5 text-white rounded-lg transition"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex  items-center gap-2 pt-1">
                <button className="inline-flex items-center gap-3 text-xs text-cyan-600 hover:text-amber-500 transition-colors duration-300 ease-in-out">
                  <Wand2 size={10} className=" " />
                  Rewrite my code
                </button>
                <button className="inline-flex items-center gap-3 text-xs text-cyan-600 hover:text-amber-500 transition-colors duration-300 ease-in-out">
                  <FileJson2 size={10} className=" " />
                  Generate technical summary
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
