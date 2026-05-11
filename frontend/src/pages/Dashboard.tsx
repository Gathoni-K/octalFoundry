<<<<<<< HEAD
import React from "react";
import "./Dashboard.css";
import { Calendar, Target, BarChart3, Activity, CheckCircle, BarChart, CalendarDays, BookOpen, Gamepad2 } from "lucide-react";
import useModeStore from "../components/useModeStore";

const Dashboard = () => {
  const mode = useModeStore((state) => state.mode);

  return (
    <div className="page dashboard">
      <h1>Dashboard</h1>
      <p className="subtitle">Overview of your activity ({mode} Mode)</p>

      {/* Quick Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <Calendar size={24} />
          <h2>Next Class</h2>
          <p>
            {mode === "Academic"
              ? "Software Engineering @ 10:00 AM"
              : "No classes during holiday"}
          </p>
        </div>
        <div className="stat-card">
          <Target size={24} />
          <h2>Focus Sessions</h2>
          <p>
            {mode === "Academic"
              ? "3 completed this week"
              : "Relax and recharge"}
          </p>
        </div>
        <div className="stat-card">
          <BarChart3 size={24} />
          <h2>Analytics</h2>
          <p>
            {mode === "Academic"
              ? "85% productivity score"
              : "Holiday mode — analytics paused"}
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="activity">
        <h2>
          <Activity size={20} style={{ marginRight: "8px" }} />
          Recent Activity
        </h2>
        <ul>
          {mode === "Academic" ? (
            <>
              <li><CheckCircle size={16} style={{ marginRight: "6px" }} /> Completed Focus Session on Algorithms</li>
              <li><BarChart size={16} style={{ marginRight: "6px" }} /> Reviewed Analytics for last week</li>
              <li><CalendarDays size={16} style={{ marginRight: "6px" }} /> Added timetable entry for CIR 206</li>
            </>
          ) : (
            <>
              <li><CalendarDays size={16} style={{ marginRight: "6px" }} /> Planned holiday trip</li>
              <li><BookOpen size={16} style={{ marginRight: "6px" }} /> Read a novel</li>
              <li><Gamepad2 size={16} style={{ marginRight: "6px" }} /> Played video games</li>
            </>
          )}
        </ul>
      </div>
=======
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
>>>>>>> 90c5593e36acbb864c2b078b1fa6f213a8557055
    </div>
  );
};

export default Dashboard;
