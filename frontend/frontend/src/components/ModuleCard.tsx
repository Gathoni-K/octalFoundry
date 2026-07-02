import ProgressBar from './ProgressBar'

interface Props {
  lessonName: string
  locked?: boolean
  progress: number
}

function ModuleCard({ lessonName, locked = false, progress }: Props) {
  return (
    <div className="flex flex-col bg-white border border-gray-200 rounded-xl px-6 py-4 w-72 shadow-sm gap-3">
      <div className="flex items-center justify-between">
        <span className="text-gray-800 font-medium">{lessonName}</span>
        {locked && (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
            <path fillRule="evenodd" d="M12 2a5 5 0 00-5 5v3H6a2 2 0 00-2 2v9a2 2 0 002 2h12a2 2 0 002-2v-9a2 2 0 00-2-2h-1V7a5 5 0 00-5-5zm-3 8V7a3 3 0 116 0v3H9z" clipRule="evenodd" />
          </svg>
        )}
      </div>
      <ProgressBar progress={progress} />
    </div>
  )
}

export default ModuleCard