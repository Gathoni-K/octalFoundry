export type ModuleType = "lecture" | "lab" | "seminar";
export interface Module {
  id: number;
  name: string;
  time: string;
  location: string;
  instructor: string;
  type?: ModuleType;
}

interface ModuleState {
  modules: Module[];
  setModules: (modules: Module[]) => void;
}

const state: ModuleState = {
  modules: [],
  setModules: (modules) => {
    state.modules = modules;
  },
};

export const useModuleStore = {
  getState: () => state,
};
