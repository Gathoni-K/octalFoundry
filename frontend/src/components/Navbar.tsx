import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Sun, Moon, LayoutDashboard, Calendar, Target, GraduationCap, User, Menu, X, Folder } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../contexts/AuthContext';

const Navbar: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { userProfile } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  
  const displayName = userProfile?.displayName || userProfile?.email?.split('@')[0] || 'Student';

  // Close mobile menu on route change
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${
      isActive ? 'text-primary' : 'text-[var(--text-app)]/70'
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary text-white shadow-sm'
        : 'text-[var(--text-app)]/80 hover:bg-primary/10 hover:text-primary'
    }`;

  return (
    <>
      <nav className="sticky top-0 z-50 w-full bg-[var(--nav-bg)] backdrop-blur-md border-b border-[var(--nav-border)] px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[var(--text-app)] hover:bg-[var(--text-app)]/5 transition-colors"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <Link to="/dashboard" className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
              <GraduationCap className="text-white w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-app)]">
              Octal<span className="text-primary">Foundry</span>
            </span>
          </Link>
        </div>

        <div className="hidden md:flex items-center gap-6 lg:gap-8">
          <NavLink to="/dashboard" className={navLinkClass}>
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink to="/timetable" className={navLinkClass}>
            <Calendar size={18} />
            Timetable
          </NavLink>
          <NavLink to="/resources" className={navLinkClass}>
            <Folder size={18} />
            Resources
          </NavLink>
          <NavLink to="/focus" className={navLinkClass}>
            <Target size={18} />
            Focus
          </NavLink>
          <NavLink to="/learning" className={navLinkClass}>
            <GraduationCap size={18} />
            Learning
          </NavLink>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={toggleTheme}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[var(--text-app)]/5 transition-colors text-[var(--text-app)]"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          
          <div className="h-6 sm:h-8 w-[1px] bg-[var(--nav-border)] mx-1"></div>
          
          <Link
            to="/analytics"
            className="flex items-center gap-2 sm:gap-3 pl-1 min-h-[44px] cursor-pointer hover:opacity-80 transition-opacity"
            aria-label={`View profile for ${displayName}`}
          >
            <div className="flex flex-col items-end hidden sm:flex">
              <span className="text-sm font-semibold text-[var(--text-app)]">{displayName}</span>
              <span className="text-xs text-[var(--text-app)]/50">Pro Student</span>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-tertiary/10 border border-tertiary/20 flex items-center justify-center overflow-hidden shrink-0">
              <User className="text-tertiary w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </Link>
        </div>
      </nav>

      {/* Mobile Navigation Drawer / Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[61px] bottom-0 z-40 bg-black/40 backdrop-blur-xs flex flex-col">
          <div className="bg-[var(--card-bg)] border-b border-[var(--nav-border)] p-4 shadow-xl flex flex-col gap-1.5 animate-in slide-in-from-top-2 duration-200">
            <NavLink to="/dashboard" className={mobileNavLinkClass}>
              <LayoutDashboard size={20} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/timetable" className={mobileNavLinkClass}>
              <Calendar size={20} />
              <span>Timetable</span>
            </NavLink>
            <NavLink to="/resources" className={mobileNavLinkClass}>
              <Folder size={20} />
              <span>Resources</span>
            </NavLink>
            <NavLink to="/focus" className={mobileNavLinkClass}>
              <Target size={20} />
              <span>Focus Sessions</span>
            </NavLink>
            <NavLink to="/learning" className={mobileNavLinkClass}>
              <GraduationCap size={20} />
              <span>Learning Path</span>
            </NavLink>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
        </div>
      )}
    </>
  );
};

export default Navbar;
