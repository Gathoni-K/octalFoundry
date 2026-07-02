import { useState } from "react"

function StatusBadge() {
  const [mode, setMode] = useState<"semester" | "holiday">("semester")

  return (
    <button
      onClick={() => setMode(mode === "semester" ? "holiday" : "semester")}
      className={`px-4 py-1 rounded-full text-sm font-medium cursor-pointer transition-colors ${
        mode === "semester"
          ? "bg-blue-100 text-blue-700"
          : "bg-green-100 text-green-700"
      }`}
    >
      {mode === "semester" ? "Semester" : "Holiday"}
    </button>
  )
}

export default StatusBadge