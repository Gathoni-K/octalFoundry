import { useEffect, useState } from "react"
import { GraduationCap, Palmtree, Loader2 } from "lucide-react"
import { useModeStore } from "./useModeStore"

const TOGGLE_SEEN_KEY = "octal_mode_toggle_seen"

function StatusBadge() {
  const { mode, suggestedMode, initMode, setMode } = useModeStore()
  const [saving, setSaving] = useState(false)
  const [toggleSeen, setToggleSeen] = useState(() =>
    localStorage.getItem(TOGGLE_SEEN_KEY) === "true"
  )

  useEffect(() => {
    void initMode()
  }, [initMode])

  const handleSetMode = async (next: "Semester" | "Holiday") => {
    if (next === mode || saving) return
    setSaving(true)
    if (!toggleSeen) {
      localStorage.setItem(TOGGLE_SEEN_KEY, "true")
      setToggleSeen(true)
    }
    try {
      await setMode(next)
    } finally {
      setSaving(false)
    }
  }

  const showPulse = !toggleSeen

  return (
    <div className="flex flex-col items-start gap-1">
      {/* Segmented pill control */}
      <div
        className={`relative inline-flex items-center bg-[var(--bg-app)] p-1 rounded-full border border-[var(--nav-border)] transition-all ${
          showPulse
            ? "ring-2 ring-primary/40 ring-offset-1 ring-offset-[var(--nav-bg)] animate-pulse"
            : ""
        }`}
        role="group"
        aria-label="Learning mode"
      >
        {saving && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full z-10 bg-[var(--bg-app)]/60">
            <Loader2 size={14} className="animate-spin text-primary" />
          </span>
        )}

        {/* Semester segment */}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSetMode("Semester")}
          aria-pressed={mode === "Semester"}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer select-none ${
            mode === "Semester"
              ? "bg-tertiary text-white shadow-md"
              : "text-[var(--text-app)]/60 hover:text-[var(--text-app)]"
          }`}
        >
          <GraduationCap size={13} aria-hidden="true" />
          <span className="hidden sm:inline">Semester</span>
        </button>

        {/* Holiday segment */}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSetMode("Holiday")}
          aria-pressed={mode === "Holiday"}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer select-none ${
            mode === "Holiday"
              ? "bg-primary text-white shadow-md"
              : "text-[var(--text-app)]/60 hover:text-[var(--text-app)]"
          }`}
        >
          <Palmtree size={13} aria-hidden="true" />
          <span className="hidden sm:inline">Holiday</span>
        </button>
      </div>

      {/* Suggested mode hint */}
      {suggestedMode !== mode && !saving && (
        <span className="text-[10px] text-[var(--text-app)]/50 pl-1">
          Suggested: {suggestedMode}
        </span>
      )}
    </div>
  )
}

export default StatusBadge