import { Code2, Sigma } from "lucide-react";

export type FocusMode = "math" | "code";

interface ModeToggleProps {
  mode: FocusMode;
  onChange: (mode: FocusMode) => void;
}

export default function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div
      className="inline-flex w-full sm:w-auto rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-1"
      role="group"
      aria-label="Focus session mode"
    >
      {([
        ["math", "Math", Sigma],
        ["code", "Code", Code2],
      ] as const).map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => onChange(value)}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 min-h-[44px] text-sm font-bold transition-colors cursor-pointer select-none ${
            mode === value
              ? "bg-primary text-white shadow-sm"
              : "text-[var(--text-app)]/60 hover:text-primary"
          }`}
        >
          <Icon size={16} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
