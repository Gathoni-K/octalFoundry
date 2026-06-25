import { Sparkles, CheckCircle2, Circle } from 'lucide-react'

interface SyncItem {
  id: number
  label: string
  duration: string
  done: boolean
}

interface Props {
  items: SyncItem[]
}

function MidWeekSyncWidget({ items }: Props) {
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 w-full shadow-[var(--card-shadow)] hover:-translate-y-1 hover:shadow-primary/20 transition-all duration-300">
      <div className="flex items-center gap-2 mb-1">
        <div className="p-1.5 bg-teal-100 rounded-lg">
          <Sparkles size={14} className="text-teal-600" />
        </div>
        <h3 className="font-bold text-[var(--text-app)] text-sm">Mid-week Sync</h3>
      </div>
      <p className="text-xs text-[var(--text-app)]/50 mb-4 ml-9">
        5-minute high-velocity recall sessions generated from recent timetable scans.
      </p>

      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-[var(--bg-app)] transition-colors">
            <div className="flex items-center gap-2">
              {item.done ? (
                <CheckCircle2 size={16} className="text-teal-500" />
              ) : (
                <Circle size={16} className="text-gray-300" />
              )}
              <span className={`text-sm ${item.done ? 'text-[var(--text-app)]/40 line-through' : 'text-[var(--text-app)]'}`}>
                {item.label}
              </span>
            </div>
            <span className="text-xs text-[var(--text-app)]/40">{item.duration}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MidWeekSyncWidget