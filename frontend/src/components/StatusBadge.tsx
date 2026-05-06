import { useState } from "react"

function StatusBadge() {
  const [mode, setMode] = useState<"semester" | "holiday">("semester")

  return (
    <button
      onClick={() => setMode(mode === "semester" ? "holiday" : "semester")}
      className={`px-4 py-1 rounded-full text-sm font-semibold cursor-pointer transition-all border ${
        mode === "semester"
          ? "bg-tertiary/10 text-tertiary border-tertiary/30"
          : "bg-secondary text-neutral border-neutral/10"
      }`}
    >
      {mode === "semester" ? "Semester" : "Holiday"}
    </button>
  )
}

export default StatusBadge