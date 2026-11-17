import { create } from "zustand";

export type ModuleType = "lecture" | "tutorial" | "lab" | "seminar" | "other";
export type DayOfWeek = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
export type CertaintyLevel = "low" | "medium" | "high";
export type ReviewStatus = "needs_review" | "confirmed" | "edited";

export interface Module {
  id: string; // Session ID (source of truth)
  dayOfWeek: DayOfWeek;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  unitName: string;
  location: string | null;
  instructor: string | null;
  moduleType: ModuleType;
  certainty: CertaintyLevel;
  confirmed: boolean;
  // Additive optional fields from database layer
  legacyEntryId?: string | null;
  userEdited?: boolean;
  fieldConfidence?: Record<string, unknown>;
  reviewStatus?: ReviewStatus;
  original_values?: Record<string, unknown>;
}

interface ModuleState {
  modules: Module[];
  setModules: (modules: Module[]) => void;
  updateModule: (id: string, updates: Partial<Module>) => void;
  addModule: (module: Module) => void;
  removeModule: (id: string) => void;
}

export const useModuleStore = create<ModuleState>((set) => ({
  modules: [],
  setModules: (modules) => set({ modules }),
  updateModule: (id, updates) =>
    set((state) => ({
      modules: state.modules.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })),
  addModule: (module) =>
    set((state) => ({
      modules: [module, ...state.modules],
    })),
  removeModule: (id) =>
    set((state) => ({
      modules: state.modules.filter((m) => m.id !== id),
    })),
}));
