import { useState, useEffect } from "react";

// Define allowed modes
type Mode = "Academic" | "Holiday";

// Simple hook-based store to avoid dependency issues
export const useModeStore = () => {
  const [mode, setModeState] = useState<Mode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mode-storage');
      return (saved as Mode) || "Academic";
    }
    return "Academic";
  });

  const setMode = (newMode: Mode) => {
    setModeState(newMode);
    localStorage.setItem('mode-storage', newMode);
  };

  const toggleMode = () => {
    const newMode = mode === "Academic" ? "Holiday" : "Academic";
    setMode(newMode);
  };

  return { mode, setMode, toggleMode };
};

export default useModeStore;
