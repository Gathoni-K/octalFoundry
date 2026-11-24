import { useEffect, useState } from 'react';
import OttoAvatar from './OttoAvatar';

const CONCEPT_SKELETON_KEYS = ['concept-sk-1', 'concept-sk-2', 'concept-sk-3', 'concept-sk-4'];
const WEAKNESS_SKELETON_KEYS = ['weakness-sk-1', 'weakness-sk-2', 'weakness-sk-3'];

export default function DashboardSkeleton() {
  const [isWakingUp, setIsWakingUp] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsWakingUp(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className="space-y-8 animate-in fade-in duration-300 select-none"
      role="status"
      aria-busy="true"
      aria-label="Loading dashboard..."
    >
      <span className="sr-only">Loading dashboard...</span>

      {/* Waking Up Otto Notice (appears when cold start takes > 3s) */}
      {isWakingUp && (
        <div className="p-4 sm:p-5 rounded-2xl bg-primary/10 border border-primary/25 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left shadow-lg shadow-primary/5 animate-in fade-in slide-in-from-top-3 duration-500">
          <div className="p-2.5 rounded-2xl bg-[var(--card-bg)] border border-primary/30 shrink-0 animate-pulse shadow-sm">
            <OttoAvatar size="md" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-bold text-primary flex items-center justify-center sm:justify-start gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
              </span>
              Waking up Otto...
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-app)]/75">
              Your backend server was asleep, this might take up to 30 seconds.
            </p>
          </div>
        </div>
      )}

      {/* Header Skeleton */}
      <header className="space-y-3">
        <div className="h-8 w-64 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl animate-pulse" />
        <div className="h-4 w-96 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-lg animate-pulse" />
        <div className="h-6 w-28 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-full animate-pulse mt-2" />
      </header>

      {/* Sync & Sprint + Widgets Grid Skeleton */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-6 bg-primary/40 rounded-full animate-pulse" />
          <div className="h-6 w-36 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-lg animate-pulse" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Sync Card */}
          <div className="lg:col-span-2 h-64 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 animate-pulse space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-4 w-32 bg-[var(--nav-border)] rounded" />
              <div className="h-6 w-20 bg-[var(--nav-border)] rounded-full" />
            </div>
            <div className="h-6 w-3/4 bg-[var(--nav-border)] rounded" />
            <div className="h-4 w-1/2 bg-[var(--nav-border)] rounded" />
            <div className="pt-8 flex gap-3">
              <div className="h-10 w-32 bg-primary/20 rounded-xl" />
              <div className="h-10 w-24 bg-[var(--nav-border)] rounded-xl" />
            </div>
          </div>

          {/* Concept Mastery Widget */}
          <div className="lg:col-span-1 h-64 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 animate-pulse space-y-4">
            <div className="h-4 w-36 bg-[var(--nav-border)] rounded" />
            <div className="space-y-3 pt-2">
              {CONCEPT_SKELETON_KEYS.map((itemKey) => (
                <div key={itemKey} className="space-y-1.5">
                  <div className="flex justify-between">
                    <div className="h-3 w-24 bg-[var(--nav-border)] rounded" />
                    <div className="h-3 w-8 bg-[var(--nav-border)] rounded" />
                  </div>
                  <div className="h-2 w-full bg-[var(--nav-border)] rounded-full" />
                </div>
              ))}
            </div>
          </div>

          {/* Weakness Profile Widget */}
          <div className="lg:col-span-2 h-56 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 animate-pulse space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-4 w-40 bg-[var(--nav-border)] rounded" />
              <div className="h-4 w-20 bg-[var(--nav-border)] rounded" />
            </div>
            <div className="space-y-2 pt-2">
              {WEAKNESS_SKELETON_KEYS.map((itemKey) => (
                <div key={itemKey} className="h-10 w-full bg-[var(--nav-border)]/50 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Daily Probe Widget */}
          <div className="lg:col-span-1 h-56 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 animate-pulse space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[var(--nav-border)]" />
              <div className="h-4 w-32 bg-[var(--nav-border)] rounded" />
            </div>
            <div className="h-4 w-full bg-[var(--nav-border)] rounded pt-2" />
            <div className="h-4 w-4/5 bg-[var(--nav-border)] rounded" />
            <div className="pt-4">
              <div className="h-10 w-full bg-[var(--nav-border)] rounded-xl" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
