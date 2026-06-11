import ProgressBar from './ProgressBar'
import LoadingSpinner from './LoadingSpinner'

interface Props {
  lessonName: string
  locked?: boolean
  progress: number
  loading?: boolean
}

function ModuleCard({ lessonName, locked = false, progress, loading = false }: Props) {
  return (
    <div className="relative flex flex-col bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl px-6 py-5 w-full max-w-sm shadow-[var(--card-shadow)] gap-4 hover:shadow-primary/20 hover:-translate-y-1 transition-all duration-300">
      {loading && <LoadingSpinner />}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[var(--text-app)] font-bold text-lg truncate" title={lessonName}>{lessonName}</span>
        {locked && (
          <div className="p-2 bg-neutral/10 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[var(--text-app)]/30" viewBox="0 0 24 24" fill="currentColor">
              <path fillRule="evenodd" d="M12 2a5 5 0 00-5 5v3H6a2 2 0 00-2 2v9a2 2 0 002 2h12a2 2 0 002-2v-9a2 2 0 00-2-2h-1V7a5 5 0 00-5-5zm-3 8V7a3 3 0 116 0v3H9z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>
      <ProgressBar progress={progress} />
      <div className="flex items-center justify-between mt-2">
        <span className="text-xs font-medium text-[var(--text-app)]/40">Next Step: Logic Gates</span>
        <button className="text-xs font-bold text-primary hover:underline transition-all">Resume</button>
      </div>
    </div>
  )
}

export default ModuleCard