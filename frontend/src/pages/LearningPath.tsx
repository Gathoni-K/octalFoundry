import { modules } from '../data/modules'
import ModuleCard from '../components/ModuleCard'

function LearningPath() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full max-w-6xl justify-items-center">
      {modules.map((module) => (
        <ModuleCard key={module.id} lessonName={module.lessonName} locked={module.locked} progress={module.progress} />
      ))}
    </div>
  )
}

export default LearningPath