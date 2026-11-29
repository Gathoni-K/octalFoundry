import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { getAnalyticsSummary } from '../api/analytics';
import type { AnalyticsSummary, GridCell } from '../api/analytics';

const getCellClass = (val: GridCell) =>
  val === 1
    ? 'bg-primary'
    : 'bg-[var(--card-muted)]';

const Analytics: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<number | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await getAnalyticsSummary();
      setData(summary);
    } catch (err) {
      console.error('Failed to load analytics:', err);
      setError('Could not load your study progress right now.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const streak = data ? `${data.streakDays} ${data.streakDays === 1 ? 'day' : 'days'}` : '0 days';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-app)]">
            Study progress
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            See how consistently you have been studying and how far along your roadmap you are.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] px-5 py-3 shadow-[var(--card-shadow)] self-start sm:self-auto">
          <span className="text-xs font-medium text-[var(--text-muted)] block">Current streak</span>
          <p className="text-2xl font-bold text-primary mt-0.5">
            {loading ? '—' : streak}
          </p>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 dark:border-red-800 bg-red-500/10 p-4 flex items-center justify-between gap-4"
        >
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-red-300 dark:border-red-700 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-500/10 cursor-pointer shrink-0"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Study Activity Grid */}
        <section className="bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 rounded-xl shadow-[var(--card-shadow)] flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-app)]">Daily activity</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Last 90 days of submitted work</p>
              </div>
            </div>

            <div className="my-6">
              {loading ? (
                <div className="h-36 rounded-lg bg-[var(--card-muted)] animate-pulse" />
              ) : !data || data.grid.length === 0 ? (
                <div className="flex flex-col items-start justify-center p-5 border border-[var(--nav-border)] rounded-lg gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-app)]">No activity recorded yet</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Once you submit a math or coding problem, your daily study days will show up here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/focus')}
                    className="px-4 py-2 min-h-[44px] rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Start a session
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 overflow-x-auto pb-2">
                  {data.grid.map((row, rIdx) => (
                    <div key={rIdx} className="flex gap-1.5 min-w-[460px]">
                      {row.map((val, cIdx) => (
                        <div
                          key={cIdx}
                          className={`w-5 h-5 rounded-sm ${getCellClass(val)}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--nav-border)] pt-4 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-primary rounded-sm" aria-hidden="true" />
              <span>Active day</span>
            </div>
            <span>Based on your submissions</span>
          </div>
        </section>

        {/* Roadmap Progress */}
        <section className="bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 rounded-xl shadow-[var(--card-shadow)] flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-app)]">Roadmap progress</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Milestone completion across your active study plan.
            </p>

            <div className="my-6">
              {loading ? (
                <div className="h-36 rounded-lg bg-[var(--card-muted)] animate-pulse" />
              ) : !data || data.mastery.totalMilestones === 0 ? (
                <div className="flex flex-col items-start justify-center p-5 border border-[var(--nav-border)] rounded-lg gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-app)]">No active roadmap yet</h3>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Create a roadmap to track your completed, in-progress, and upcoming milestones.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/focus')}
                    className="px-4 py-2 min-h-[44px] rounded-lg border border-[var(--nav-border)] hover:bg-[var(--card-muted)] text-[var(--text-app)] text-xs font-medium transition-colors cursor-pointer"
                  >
                    Go to Focus Sessions
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {[
                    {
                      label: 'Completed',
                      count: data.mastery.completed,
                      color: 'bg-tertiary',
                      pct: Math.round((data.mastery.completed / data.mastery.totalMilestones) * 100),
                    },
                    {
                      label: 'In progress',
                      count: data.mastery.inProgress,
                      color: 'bg-primary',
                      pct: Math.round((data.mastery.inProgress / data.mastery.totalMilestones) * 100),
                    },
                    {
                      label: 'Not started',
                      count: data.mastery.notStarted,
                      color: 'bg-[var(--nav-border)]',
                      pct: Math.round((data.mastery.notStarted / data.mastery.totalMilestones) * 100),
                    },
                  ].map((row, idx) => (
                    <div
                      key={row.label}
                      className="relative"
                      onMouseEnter={() => setActiveModule(idx)}
                      onMouseLeave={() => setActiveModule(null)}
                    >
                      <div
                        className={`absolute bottom-full mb-1.5 bg-[var(--text-app)] text-[var(--bg-app)] rounded-md px-2 py-1 text-[11px] font-medium z-10 transition-opacity ${
                          activeModule === idx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                        }`}
                      >
                        {row.count} milestones
                      </div>
                      <div className="flex items-center justify-between text-xs font-medium text-[var(--text-app)] mb-1">
                        <span>{row.label}</span>
                        <span className="text-[var(--text-muted)]">{row.pct}%</span>
                      </div>
                      <div className="h-2.5 bg-[var(--card-muted)] rounded-full overflow-hidden">
                        <div
                          className={`h-full ${row.color} rounded-full transition-all duration-300`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <p className="text-xs text-[var(--text-muted)] pt-2">
                    {data.mastery.completionPercent}% complete · {data.mastery.totalMilestones} total milestones
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Analytics;
