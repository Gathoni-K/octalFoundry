import { Calendar, CheckCircle2, Circle } from 'lucide-react'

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
    <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl p-6 w-full shadow-[var(--card-shadow)]">
      <div className="flex items-center gap-2 mb-1">
        <div className="p-1.5 bg-tertiary/10 rounded-lg">
          <Calendar size={14} className="text-tertiary" aria-hidden="true" />
        </div>
        <h3 className="font-semibold text-[var(--text-app)] text-sm">Mid-week review</h3>
      </div>
      <p className="text-xs text-[var(--text-muted)] mb-4 ml-9">
        Short 5-minute review sessions from your schedule.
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