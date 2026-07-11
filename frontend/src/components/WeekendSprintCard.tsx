import { ArrowUpRight, Zap } from 'lucide-react'

interface Props {
  tag: string
  title: string
  description: string
  ctaLabel: string
  onAction?: () => void
}

function WeekendSprintCard({ tag, title, description, ctaLabel, onAction }: Props) {
  return (
    <div
      className="relative rounded-2xl overflow-hidden p-8 w-full min-h-[260px] flex flex-col justify-between shadow-lg group cursor-pointer border hover:-translate-y-1 hover:shadow-2xl hover:shadow-orange-500/20 transition-all duration-300"
      style={{
        background: 'var(--sprint-grad)',
        borderColor: 'var(--sprint-border)'
      }}
    >
      <div className="absolute inset-0" style={{ backgroundColor: 'var(--sprint-overlay)' }}></div>

      <div className="absolute inset-0 opacity-20" style={{
        backgroundImage: 'radial-gradient(circle at 70% 30%, rgba(249,115,22,0.25) 0%, transparent 50%)'
      }}></div>

      <button className="absolute top-5 right-5 p-2 bg-white/10 rounded-full text-white/70 group-hover:bg-white/20 group-hover:text-white transition-all">
        <ArrowUpRight size={18} />
      </button>

      <div className="relative z-10 flex items-center gap-2 w-fit bg-orange-500/90 text-white text-[11px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-md">
        <Zap size={12} />
        {tag}
      </div>

      <div className="relative z-10 mt-6">
        <h2 className="text-white text-2xl md:text-3xl font-bold leading-tight mb-3">
          {title}
        </h2>
        <p className="text-white/60 text-sm max-w-md mb-6">
          {description}
        </p>
        <button
          onClick={onAction}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors cursor-pointer"
        >
          {ctaLabel}
          <ArrowUpRight size={16} />
        </button>
      </div>
    </div>
  )
}

export default WeekendSprintCard