import './App.css'
import PrimaryButton from './components/PrimaryButton'
import StatusBadge from './components/StatusBadge'
import ModuleCard from './components/ModuleCard'

function App() {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center gap-10">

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
        <p className="text-gray-500 text-sm font-medium uppercase tracking-wide">Module Card</p>
        <ModuleCard lessonName="Introduction to React" locked={true} />
        <ModuleCard lessonName="Advanced Tailwind" locked={false} />
      </div>

    </div>
  )
}

export default App