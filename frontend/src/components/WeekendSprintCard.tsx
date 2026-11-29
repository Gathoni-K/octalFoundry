import { ArrowUpRight } from 'lucide-react';

interface Props {
  tag: string;
  title: string;
  description: string;
  ctaLabel: string;
  onAction?: () => void;
}

function WeekendSprintCard({ tag, title, description, ctaLabel, onAction }: Props) {
  return (
    <div className="rounded-xl p-6 sm:p-8 w-full min-h-[220px] flex flex-col justify-between bg-[var(--surface-accent)] border border-[var(--surface-accent-border)] shadow-[var(--card-shadow)]">
      <div>
        <span className="inline-block text-xs font-semibold text-primary">
          {tag}
        </span>
        <h3 className="text-[var(--text-app)] text-xl sm:text-2xl font-bold leading-snug mt-2">
          {title}
        </h3>
        <p className="text-[var(--text-muted)] text-sm max-w-md mt-2">
          {description}
        </p>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2.5 min-h-[44px] rounded-lg font-medium text-sm transition-colors cursor-pointer"
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default WeekendSprintCard;
