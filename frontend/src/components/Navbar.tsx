import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Target,
  User,
  Folder,
  Compass,
  Layers,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import StatusBadge from './StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { useModeStore } from './useModeStore';

const Navbar: React.FC = () => {
  const { userProfile } = useAuth();
  const mode = useModeStore((state) => state.mode);
  const isHoliday = mode === 'Holiday';

  const displayName = userProfile?.displayName || userProfile?.email?.split('@')[0] || 'Student';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary ${
      isActive ? 'text-primary' : 'text-[var(--text-muted)]'
    }`;

  return (
    <nav className="sticky top-0 z-40 w-full bg-[var(--nav-bg)] border-b border-[var(--nav-border)] px-4 sm:px-6 py-2.5 md:py-3.5 flex items-center justify-between">
      <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0">
        <img
          src="/octalFoundryLogo.png"
          alt="OctalFoundry"
          className="h-8 w-auto object-contain"
        />
        <span className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-app)]">
          OctalFoundry
        </span>
      </Link>

      <div className="hidden md:flex items-center gap-6 lg:gap-8">
        <NavLink to="/dashboard" className={navLinkClass}>
          <LayoutDashboard size={18} aria-hidden="true" />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/timetable" className={navLinkClass} data-tour="timetable-nav">
          <Calendar size={18} aria-hidden="true" />
          <span>Timetable</span>
        </NavLink>
        <NavLink to="/resources" className={navLinkClass}>
          <Folder size={18} aria-hidden="true" />
          <span>Resources</span>
        </NavLink>
        <NavLink to="/focus" className={navLinkClass} data-tour="focus-sessions-nav">
          <Target size={18} aria-hidden="true" />
          <span>Focus</span>
        </NavLink>
        {isHoliday && (
          <>
            <NavLink to="/applications" className={navLinkClass}>
              <Compass size={18} aria-hidden="true" />
              <span>Career Tracks</span>
            </NavLink>
            <NavLink to="/roadmaps" className={navLinkClass}>
              <Layers size={18} aria-hidden="true" />
              <span>Roadmaps</span>
            </NavLink>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div data-tour="mode-toggle">
          <StatusBadge />
        </div>

        <div className="hidden md:flex">
          <ThemeToggle />
        </div>

        <div className="hidden md:block h-6 w-px bg-[var(--nav-border)] mx-1" aria-hidden="true" />

        <Link
          to="/profile"
          aria-label={`Profile for ${displayName}`}
          className="hidden md:flex items-center gap-2.5 pl-1 pr-2 py-1.5 min-h-[44px] rounded-lg hover:bg-[var(--card-muted)] transition-colors"
        >
          <span className="text-sm font-medium text-[var(--text-app)] max-w-[140px] truncate">
            {displayName}
          </span>
          <div className="w-8 h-8 rounded-full bg-[var(--card-muted)] border border-[var(--nav-border)] flex items-center justify-center shrink-0">
            <User className="text-[var(--text-muted)] w-4 h-4" aria-hidden="true" />
          </div>
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
