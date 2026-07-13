import React from 'react';
import ModuleCard from '../components/ModuleCard';
import WeekendSprintCard from '../components/WeekendSprintCard';
import ConceptMasteryWidget from '../components/ConceptMasteryWidget';
import MidWeekSyncWidget from '../components/MidWeekSyncWidget';
import { BookOpen, Plus } from 'lucide-react';
import DashboardContainer from '../components/DeptDaysOverlay';

const modules = [
  { id: 1, lessonName: "Computer Architecture", progress: 65, locked: false },
  { id: 2, lessonName: "Data Structures", progress: 42, locked: false },
  { id: 3, lessonName: "Operating Systems", progress: 12, locked: true },
]

const concepts = [
  { id: 1, name: "Fluid Dynamics", mastery: 88 },
  { id: 2, name: "Material Science", mastery: 64 },
  { id: 3, name: "Control Systems", mastery: 42 },
]

const syncItems = [
  { id: 1, label: "Review Bernoulli's Equation", duration: "5m", done: true },
  { id: 2, label: "Stress-Strain Curve Anomaly", duration: "5m", done: false },
]

const Dashboard: React.FC = () => {
  return (
    <>
      <DashboardContainer />

    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

      <header>
        <h1 className="text-3xl font-bold text-gray-800">Welcome back, Alex!</h1>
        <p className="text-gray-500 mt-2">Here's what's happening with your studies today.</p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-gray-800">
          <span className="w-2 h-6 bg-orange-500 rounded-full"></span>
          Sync & Sprint
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <WeekendSprintCard
              tag="Weekend Sprints"
              title="Deep Dive: Advanced Thermodynamics"
              description="Structured 4-hour high-intensity module synthesized from OCR lecture notes. No distractions."
              ctaLabel="Prepare Setup"
            />
          </div>
          <ConceptMasteryWidget concepts={concepts} />
          <div className="lg:col-span-2">
            <MidWeekSyncWidget items={syncItems} />
          </div>
        </div>
      </section>

      <section>
        {modules.length > 0 ? (
          <>
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-gray-800">
              <span className="w-2 h-6 bg-orange-500 rounded-full"></span>
              Active Modules
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {modules.map((module) => (
                <ModuleCard
                  key={module.id}
                  lessonName={module.lessonName}
                  progress={module.progress}
                  locked={module.locked}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 gap-4 border border-dashed border-gray-300 rounded-xl">
            <div className="p-4 bg-gray-100 rounded-full">
              <BookOpen className="w-8 h-8 text-gray-400" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-700">Hey Alex, want to hit that project?</h3>
              <p className="text-gray-400 text-sm mt-1">Your modules will show up here once you're enrolled.</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium cursor-pointer hover:bg-orange-600 transition">
              <Plus className="w-4 h-4" />
              Add Module
            </button>
          </div>
        )}
      </section>
      </div>
    </>
  );
};

export default Dashboard;
