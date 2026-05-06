import './App.css'
import PrimaryButton from './components/PrimaryButton'
import StatusBadge from './components/StatusBadge'
import LearningPath from './pages/LearningPath'

function App() {
  return (
    <div className="min-h-screen bg-dark-bg text-neutral flex flex-col items-center gap-8 py-6 sm:py-10 px-4">

      <div className="flex flex-col items-center gap-3">
        <p className="text-neutral/40 text-sm font-semibold uppercase tracking-widest">Primary Button</p>
        <div className="flex flex-wrap justify-center gap-4">
          <PrimaryButton label="Click me" />
          <PrimaryButton label="Disabled" disabled={true} />
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <p className="text-neutral/40 text-sm font-semibold uppercase tracking-widest">Status Badge</p>
        <StatusBadge />
      </div>

      <div className="flex flex-col items-center gap-6 w-full max-w-7xl">
        <p className="text-neutral/40 text-sm font-semibold uppercase tracking-widest">Learning Path</p>
        <LearningPath />
      </div>



    </div>
  )
}

export default App