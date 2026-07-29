import { create } from "zustand";

export type ModuleType = "lecture" | "lab" | "seminar" | "other";

interface Module {
  id: string;
  name: string;
  time: string;
  location: string;
  instructor: string;
  type: ModuleType;
}

interface ModuleState {
  modules: Module[];
  setModules: (modules: Module[]) => void;
}

export const useModuleStore = create<ModuleState>((set) => ({
  modules: [],
  setModules: (modules) => set({ modules }),
}));