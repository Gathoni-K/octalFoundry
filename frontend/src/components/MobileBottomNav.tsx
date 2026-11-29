import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Calendar, Target, Folder, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/timetable', label: 'Timetable', icon: Calendar },
  { to: '/focus', label: 'Focus', icon: Target },
  { to: '/resources', label: 'Resources', icon: Folder },
  { to: '/profile', label: 'Profile', icon: User },
];

const MobileBottomNav: React.FC = () => {
  const { userProfile } = useAuth();

  // Hide during onboarding so the bottom bar never competes with the walkthrough sheet
  if (userProfile && !userProfile.hasOnboarded) {
    return null;
  }

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--nav-bg)] border-t border-[var(--nav-border)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-5 h-16">
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-primary'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-app)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                <span className="leading-none">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
