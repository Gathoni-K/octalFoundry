<<<<<<< HEAD
import React from "react";

const Analytics = () => {
  return (
    <div className="page">
      <h1>Analytics</h1>
      <p>Insights and performance</p>
=======
import React from 'react';
import { BarChart3, TrendingUp, Clock, Award } from 'lucide-react';

const Analytics: React.FC = () => {
  const stats = [
    { label: 'Study Hours', value: '124h', icon: Clock, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Modules Finished', value: '12', icon: Award, color: 'text-tertiary', bg: 'bg-tertiary/10' },
    { label: 'Avg. Focus', value: '88%', icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  ];

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-right-4 duration-700">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-app)]">Performance Analytics</h1>
        <p className="text-[var(--text-app)]/60 mt-2">Track your progress and optimize your learning.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-[var(--card-bg)] p-6 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)] flex items-center gap-6">
            <div className={`w-14 h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center`}>
              <stat.icon size={28} />
            </div>
            <div>
              <p className="text-sm text-[var(--text-app)]/50 font-medium">{stat.label}</p>
              <p className="text-2xl font-bold text-[var(--text-app)]">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[var(--card-bg)] p-8 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)] h-80 flex flex-col items-center justify-center space-y-4">
        <BarChart3 size={48} className="text-[var(--text-app)]/20" />
        <p className="text-[var(--text-app)]/40 font-medium text-center">Activity chart will appear here as you complete sessions.</p>
      </div>
>>>>>>> 90c5593e36acbb864c2b078b1fa6f213a8557055
    </div>
  );
};

<<<<<<< HEAD
export default Analytics;
=======
export default Analytics;
>>>>>>> 90c5593e36acbb864c2b078b1fa6f213a8557055
