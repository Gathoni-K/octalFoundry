<<<<<<< HEAD
import React from "react";

const FocusSessions = () => {
  return (
    <div className="page">
      <h1>Focus Sessions</h1>
      <p>Track your study sessions</p>
=======
import React from 'react';
import { Timer, Coffee, Zap } from 'lucide-react';

const FocusSessions: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-12 animate-in zoom-in-95 duration-500">
      <div className="text-center">
        <h1 className="text-4xl font-black text-[var(--text-app)] mb-4 tracking-tight">Focus Session</h1>
        <p className="text-[var(--text-app)]/50">Stay focused, stay productive.</p>
      </div>

      <div className="relative w-64 h-64 flex items-center justify-center">
        <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin duration-[3000ms]"></div>
        <span className="text-5xl font-mono font-bold text-[var(--text-app)]">25:00</span>
      </div>

      <div className="flex gap-6">
        <button className="flex flex-col items-center gap-2 group">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center group-hover:bg-primary transition-colors group-hover:text-white text-primary">
            <Zap size={24} />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-app)]/40">Work</span>
        </button>
        <button className="flex flex-col items-center gap-2 group">
          <div className="w-14 h-14 bg-tertiary/10 rounded-2xl flex items-center justify-center group-hover:bg-tertiary transition-colors group-hover:text-white text-tertiary">
            <Coffee size={24} />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-app)]/40">Break</span>
        </button>
      </div>

      <button className="bg-primary text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all">
        Start Session
      </button>
>>>>>>> 90c5593e36acbb864c2b078b1fa6f213a8557055
    </div>
  );
};

<<<<<<< HEAD
export default FocusSessions;
=======
export default FocusSessions;
>>>>>>> 90c5593e36acbb864c2b078b1fa6f213a8557055
