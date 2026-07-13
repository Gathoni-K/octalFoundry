import React from 'react';
import { NavLink } from 'react-router-dom';
import { Sun, Moon, LayoutDashboard, Calendar, Target, BarChart3, GraduationCap, User, Folder } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const Navbar: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="sticky top-0 z-50 w-full bg-[var(--nav-bg)] backdrop-blur-md border-b border-[var(--nav-border)] px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
          <GraduationCap className="text-white w-6 h-6" />
        </div>
        <span className="text-xl font-bold tracking-tight text-[var(--text-app)]">
          Octal<span className="text-primary">Foundry</span>
        </span>
      </div>

      <div className="hidden md:flex items-center gap-8">
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${isActive ? 'text-primary' : 'text-[var(--text-app)]/70'}`}
        >
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>
        <NavLink 
          to="/timetable" 
          className={({ isActive }) => `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${isActive ? 'text-primary' : 'text-[var(--text-app)]/70'}`}
        >
          <Calendar size={18} />
          Timetable
        </NavLink>
        <NavLink 
          to="/resources" 
          className={({ isActive }) => `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${isActive ? 'text-primary' : 'text-[var(--text-app)]/70'}`}
        >
          <Folder size={18} />
          Resources
        </NavLink>
        <NavLink 
          to="/focus" 
          className={({ isActive }) => `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${isActive ? 'text-primary' : 'text-[var(--text-app)]/70'}`}
        >
          <Target size={18} />
          Focus
        </NavLink>
        <NavLink 
          to="/analytics" 
          className={({ isActive }) => `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${isActive ? 'text-primary' : 'text-[var(--text-app)]/70'}`}
        >
          <BarChart3 size={18} />
          Analytics
        </NavLink>
        <NavLink 
          to="/learning" 
          className={({ isActive }) => `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${isActive ? 'text-primary' : 'text-[var(--text-app)]/70'}`}
        >
          <GraduationCap size={18} />
          Learning
        </NavLink>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full hover:bg-[var(--text-app)]/5 transition-colors text-[var(--text-app)]"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>
        
        <div className="h-8 w-[1px] bg-[var(--nav-border)] mx-2"></div>
        
        <div className="flex items-center gap-3 pl-2">
          <div className="flex flex-col items-end hidden sm:flex">
            <span className="text-sm font-semibold text-[var(--text-app)]">Alex Johnson</span>
            <span className="text-xs text-[var(--text-app)]/50">Pro Student</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-tertiary/10 border border-tertiary/20 flex items-center justify-center overflow-hidden">
            <User className="text-tertiary w-6 h-6" />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
