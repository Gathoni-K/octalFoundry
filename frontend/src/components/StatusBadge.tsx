import { useEffect, useState } from "react"
import { useModeStore } from "./useModeStore"

function StatusBadge() {
  const { mode, suggestedMode, initMode, setMode } = useModeStore()
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void initMode()
  }, [initMode])

  const toggleMode = async () => {
    setSaving(true)
    try {
      await setMode(mode === "Semester" ? "Holiday" : "Semester")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        onClick={() => void toggleMode()}
        disabled={saving}
        className={`px-4 py-1 rounded-full text-sm font-semibold cursor-pointer transition-all border disabled:opacity-60 ${
        mode === "Semester"
          ? "bg-tertiary/10 text-tertiary border-tertiary/30"
          : "bg-secondary text-neutral border-neutral/10"
        }`}
      >
        {mode}
      </button>
      {suggestedMode !== mode && (
        <span className="text-[10px] text-[var(--text-app)]/50">
          Suggested: {suggestedMode}
        </span>
      )}
    </div>
  )
}

export default StatusBadge