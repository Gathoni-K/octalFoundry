import { modules } from '../data/modules'
import ModuleCard from '../components/ModuleCard'
import { BookOpen, Plus } from 'lucide-react'

function LearningPath() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold">Learning Path</h1>
        <p className="text-gray-500 mt-2">Track your progress across all modules.</p>
      </header>

      {modules.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
          {modules.map((module) => (
            <ModuleCard key={module.id} lessonName={module.lessonName} locked={module.locked} progress={module.progress} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 gap-4 border border-dashed border-gray-300 rounded-xl">
          <div className="p-4 bg-gray-100 rounded-full">
            <BookOpen className="w-8 h-8 text-gray-400" />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-700">No modules yet!</h3>
            <p className="text-gray-400 text-sm mt-1">Your learning path is empty. Start by adding a module.</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium cursor-pointer hover:bg-orange-600 transition">
            <Plus className="w-4 h-4" />
            Browse Courses
          </button>
        </div>
      )}
    </div>
  )
}

export default LearningPath