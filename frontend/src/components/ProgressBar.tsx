interface Props {
  progress: number
}

function ProgressBar({ progress }: Props) {
  return (
    <div className="w-full flex flex-col gap-1">
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${progress}%` }}>
        </div>
      </div>
      <span className="text-gray-400 text-xs">{progress}%</span>
    </div>
  )
}

export default ProgressBar