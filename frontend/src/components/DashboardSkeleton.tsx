const CONCEPT_SKELETON_KEYS = ['concept-sk-1', 'concept-sk-2', 'concept-sk-3', 'concept-sk-4'];
const WEAKNESS_SKELETON_KEYS = ['weakness-sk-1', 'weakness-sk-2', 'weakness-sk-3'];
const MODULE_SKELETON_KEYS = ['module-sk-1', 'module-sk-2', 'module-sk-3'];

export default function DashboardSkeleton() {
  return (
    <div
      className="space-y-8 animate-in fade-in duration-300 select-none"
      role="status"
      aria-busy="true"
      aria-label="Loading dashboard..."
    >
      <span className="sr-only">Loading dashboard...</span>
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

      {/* Active Modules Skeleton */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-6 bg-primary/40 rounded-full animate-pulse" />
          <div className="h-6 w-32 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-lg animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MODULE_SKELETON_KEYS.map((itemKey) => (
            <div key={itemKey} className="h-40 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] p-6 animate-pulse space-y-3">
              <div className="h-4 w-20 bg-[var(--nav-border)] rounded" />
              <div className="h-5 w-40 bg-[var(--nav-border)] rounded" />
              <div className="pt-4 h-2 w-full bg-[var(--nav-border)] rounded-full" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

