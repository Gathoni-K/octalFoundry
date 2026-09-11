import { create } from 'zustand'
import { fetchCalendarMode } from '../api/calendar'

type Mode = 'Semester' | 'Holiday'

interface ModeStore {
  mode: Mode
  setMode: (mode: Mode) => void
  initMode: () => Promise<void>
}

export const useModeStore = create<ModeStore>((set) => ({
  mode: 'Semester',
  setMode: (mode) => set({ mode }),
  initMode: async () => {
    try {
      const calendarMode = await fetchCalendarMode()
      set({ mode: calendarMode === 'school' ? 'Semester' : 'Holiday' })
    } catch {
      // silently fall through — default of Semester is acceptable
    }
  },
}))
