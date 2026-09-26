import { create } from "zustand";

export type ModuleType = "lecture" | "lab" | "seminar" | "other";
export type DayOfWeek = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
export type CertaintyLevel = "low" | "medium" | "high";

export interface Module {
  id: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  unitName: string;
  location: string | null;
  instructor: string | null;
  moduleType: ModuleType;
  certainty: CertaintyLevel;
  confirmed: boolean;
}

interface ModuleState {
  modules: Module[];
  setModules: (modules: Module[]) => void;
  updateModule: (id: string, updates: Partial<Module>) => void;
}

export const useModuleStore = create<ModuleState>((set) => ({
  modules: [],
  setModules: (modules) => set({ modules }),
  updateModule: (id, updates) =>
    set((state) => ({
      modules: state.modules.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })),
}));