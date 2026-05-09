interface Props {
  progress: number
}

function ProgressBar({ progress }: Props) {
  return (
    <div className="w-full flex flex-col gap-2">
      <div className="w-full bg-[var(--text-app)]/5 rounded-full h-2.5 overflow-hidden border border-[var(--nav-border)]">
        <div 
          className="bg-primary h-full rounded-full shadow-[0_0_12px_rgba(230,126,34,0.4)] transition-all duration-500 ease-out" 
          style={{ width: `${progress}%` }}
        >
        </div>
      </div>
      <div className="flex justify-between items-center">
        <span className="text-[var(--text-app)]/40 text-[10px] font-bold uppercase tracking-wider">{progress}% COMPLETE</span>
        <span className="text-[var(--text-app)]/40 text-[10px] font-bold uppercase tracking-wider">Target: 100%</span>
      </div>
    </div>
  )
}

export default ProgressBar