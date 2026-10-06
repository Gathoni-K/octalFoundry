import { create } from 'zustand'
import { fetchMyCalendarMode, updateMyCalendarMode, type CalendarMode } from '../api/calendar'

type Mode = 'Semester' | 'Holiday'

interface ModeStore {
  mode: Mode
  suggestedMode: Mode
  initialized: boolean
  setMode: (mode: Mode) => Promise<void>
  initMode: () => Promise<void>
}

const toLabel = (mode: CalendarMode): Mode => mode === 'school' ? 'Semester' : 'Holiday'
const toValue = (mode: Mode): CalendarMode => mode === 'Semester' ? 'school' : 'holiday'

export const useModeStore = create<ModeStore>((set, get) => ({
  mode: 'Semester',
  suggestedMode: 'Semester',
  initialized: false,
  setMode: async (mode) => {
    const response = await updateMyCalendarMode(toValue(mode))
    set({ mode: toLabel(response.mode), suggestedMode: toLabel(response.suggestedMode) })
  },
  initMode: async () => {
    if (get().initialized) return
    set({ initialized: true })
    try {
      const response = await fetchMyCalendarMode()
      set({ mode: toLabel(response.mode), suggestedMode: toLabel(response.suggestedMode) })
    } catch {
      set({ initialized: false })
    }
  },
}))
