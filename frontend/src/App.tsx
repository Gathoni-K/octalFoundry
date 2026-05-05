import './App.css'
import PrimaryButton from './components/PrimaryButton'
import StatusBadge from './components/StatusBadge'
import LearningPath from './components/LearningPath'

function App() {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center gap-8 py-10">

      <div className="flex flex-col items-center gap-3">
        <p className="text-gray-500 text-sm font-medium uppercase tracking-wide">Primary Button</p>
        <div className="flex gap-4">
          <PrimaryButton label="Click me" />
          <PrimaryButton label="Disabled" disabled={true} />
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <p className="text-gray-500 text-sm font-medium uppercase tracking-wide">Status Badge</p>
        <StatusBadge />
      </div>

      <div className="flex flex-col items-center gap-3">
        <p className="text-gray-500 text-sm font-medium uppercase tracking-wide">Learning Path</p>
        <LearningPath />
      </div>

      

    </div>
  )
}

export default App