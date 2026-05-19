import React from 'react';
import ModuleCard from '../components/ModuleCard';

const Dashboard: React.FC = () => {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-app)]">Welcome back, Alex!</h1>
        <p className="text-[var(--text-app)]/60 mt-2">Here's what's happening with your studies today.</p>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <span className="w-2 h-6 bg-primary rounded-full"></span>
          Active Modules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ModuleCard lessonName="Computer Architecture" progress={65} />
          <ModuleCard lessonName="Data Structures" progress={42} />
          <ModuleCard lessonName="Operating Systems" progress={12} locked={true} />
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
