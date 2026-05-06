import { modules } from '../data/modules'
import ModuleCard from '../components/ModuleCard'

function LearningPath() {
  return (
    <div className="flex flex-col gap-4">
      {modules.map((module) => (
        <ModuleCard key={module.id} lessonName={module.lessonName} locked={module.locked} progress={module.progress} />
      ))}
    </div>
  )
}

export default LearningPath