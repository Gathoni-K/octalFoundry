import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Mode = 'Semester' | 'Holiday'

interface ModeStore {
  mode: Mode
  setMode: (mode: Mode) => void
  toggleMode: () => void
}

export const useModeStore = create<ModeStore>()(
  persist(
    (set, get) => ({
      mode: 'Semester',
      setMode: (mode) => set({ mode }),
      toggleMode: () => set({ mode: get().mode === 'Semester' ? 'Holiday' : 'Semester' }),
    }),
    { name: 'mode-storage' }
  )
)
