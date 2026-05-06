interface Props {
  progress: number
}

function ProgressBar({ progress }: Props) {
  return (
    <div className="w-full flex flex-col gap-1">
      <div className="w-full bg-dark-bg rounded-full h-2 overflow-hidden border border-neutral/5">
        <div className="bg-primary h-full rounded-full shadow-[0_0_8px_rgba(249,115,22,0.4)]" style={{ width: `${progress}%` }}>
        </div>
      </div>
      <span className="text-neutral/40 text-[10px] font-bold uppercase tracking-wider">{progress}% COMPLETE</span>
    </div>
  )
}

export default ProgressBar