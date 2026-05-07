import { create } from "zustand";

// Define allowed modes
type Mode = "Academic" | "Holiday";

interface ModeState {
  mode: Mode;
  setMode: (newMode: Mode) => void;
  toggleMode: () => void;
}

const useModeStore = create<ModeState>((set) => ({
  mode: "Academic", // default
  setMode: (newMode: Mode) => set({ mode: newMode }),
  toggleMode: () =>
    set((state) => ({
      mode: state.mode === "Academic" ? "Holiday" : "Academic",
    })),
}));

export default useModeStore;
