import React from 'react';
import { Target, CheckCircle2, RotateCcw } from 'lucide-react';
import type { StudentWeaknessItem } from '../api/diagnosis';

interface Props {
  weaknesses?: StudentWeaknessItem[];
  loading?: boolean;
}

export const WeaknessProfileWidget: React.FC<Props> = ({ weaknesses = [], loading = false }) => {
  if (loading) {
    return (
      <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 w-full shadow-[var(--card-shadow)] animate-pulse">
        <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4" />
        <div className="space-y-3">
          <div className="h-16 bg-gray-100 dark:bg-gray-800 rounded-xl" />
          <div className="h-16 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        </div>
      </div>
    );
  }

  const displayedWeaknesses = weaknesses.slice(0, 5);

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 w-full shadow-[var(--card-shadow)] hover:-translate-y-1 hover:shadow-primary/20 transition-all duration-300 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-primary/10 rounded-lg text-primary">
              <Target size={18} />
            </div>
            <h3 className="text-base font-bold text-[var(--text-app)]">Your Focus Areas</h3>
          </div>
          {displayedWeaknesses.length > 0 && (
            <span className="text-xs font-medium text-[var(--text-app)]/50">
              Top {displayedWeaknesses.length} {displayedWeaknesses.length === 1 ? 'area' : 'areas'}
            </span>
          )}
        </div>

        {displayedWeaknesses.length === 0 ? (
          <div className="py-6 flex flex-col items-center justify-center text-center gap-2">
            <div className="p-3 bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-full">
              <CheckCircle2 size={24} />
            </div>
            <p className="text-sm font-semibold text-[var(--text-app)]">You're all caught up!</p>
            <p className="text-xs text-[var(--text-app)]/60 max-w-xs">
              No recurring weaknesses detected. Keep up the great work on your learning path!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedWeaknesses.map((item) => {
              const frequencyText =
                item.frequency === 1
                  ? 'Struggled with this 1 time'
                  : `Struggled with this ${item.frequency} times`;

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-[var(--nav-border)] bg-gray-50/50 dark:bg-gray-800/40 hover:bg-gray-100/60 dark:hover:bg-gray-800/80 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-primary/10 text-primary">
                      {item.milestoneTitle}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                      <RotateCcw size={11} />
                      {frequencyText}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-app)] leading-relaxed">
                    {item.misconception}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default WeaknessProfileWidget;

