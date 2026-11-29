import { create } from 'zustand';

interface BusyState {
  activeReasons: Record<string, boolean>;
  setBusy: (key: string, busy: boolean) => void;
}

export const useBusyStore = create<BusyState>((set) => ({
  activeReasons: {},
  setBusy: (key, busy) =>
    set((state) => {
      const current = Boolean(state.activeReasons[key]);
      if (current === busy) return state;
      const next = { ...state.activeReasons };
      if (busy) {
        next[key] = true;
      } else {
        delete next[key];
      }
      return { activeReasons: next };
    }),
}));

export function useIsAppBusy(): boolean {
  return useBusyStore((state) => Object.keys(state.activeReasons).length > 0);
}
