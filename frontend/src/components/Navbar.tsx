import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Target,
  GraduationCap,
  User,
  Menu,
  X,
  Folder,
  LogOut,
  ChevronDown,
  Loader2,
  LineChart,
  Compass,
  Layers,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../hooks/useTheme';
import StatusBadge from './StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import { updateUsername } from '../api/users';
import { supabase } from '../lib/supabaseClient';
import { useModeStore } from './useModeStore';
import { useModuleStore } from '../store/StoreGlobleState';
import InstallPWAButton from './InstallPWAButton';

const Navbar: React.FC = () => {
  const { userProfile, updateLocalProfile } = useAuth();
  const mode = useModeStore((state) => state.mode);
  const isHoliday = mode === 'Holiday';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [editUsernameOpen, setEditUsernameOpen] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { theme, toggleTheme } = useTheme();

  const displayName = userProfile?.displayName || userProfile?.email?.split('@')[0] || 'Student';
  const email = userProfile?.email || '';

  // Close menus whenever the route pathname changes
  useEffect(() => {
    if (location.pathname) {
      setMobileMenuOpen(false);
      setProfileDropdownOpen(false);
    }
  }, [location.pathname]);

  // Click-outside and Escape key listener for profile dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileDropdownOpen(false);
      }
    };

    if (profileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileDropdownOpen]);

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await supabase.auth.signOut();
      useModeStore.setState({ initialized: false, mode: 'Semester', suggestedMode: 'Semester' });
      useModuleStore.getState().setModules([]);
      navigate('/login', { replace: true });
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      setSigningOut(false);
      setProfileDropdownOpen(false);
      setMobileMenuOpen(false);
    }
  };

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
            className="md:hidden flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-[var(--text-app)] bg-[var(--card-bg)] border border-[var(--nav-border)] hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-95 min-h-[44px]"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            <span className="text-xs font-semibold leading-none select-none">
              {mobileMenuOpen ? 'Close' : 'Menu'}
            </span>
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
          <NavLink to="/timetable" className={navLinkClass} data-tour="timetable-nav">
            <Calendar size={18} />
            Timetable
          </NavLink>
          <NavLink to="/resources" className={navLinkClass}>
            <Folder size={18} />
            Resources
          </NavLink>
          <NavLink to="/focus" className={navLinkClass} data-tour="focus-sessions-nav">
            <Target size={18} />
            Focus
          </NavLink>
          {isHoliday && (
            <>
              <NavLink to="/applications" className={navLinkClass}>
                <Compass size={18} />
                Applications
              </NavLink>
              <NavLink to="/roadmaps" className={navLinkClass}>
                <Layers size={18} />
                Roadmaps
              </NavLink>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mode toggle — always visible; icons-only on mobile, icons+text on desktop */}
          <div data-tour="mode-toggle">
            <StatusBadge />
          </div>
          {/* Theme toggle — desktop only; shown in mobile drawer instead */}
          <div className="hidden md:flex">
            <ThemeToggle />
          </div>

          <div className="hidden md:block h-6 sm:h-8 w-[1px] bg-[var(--nav-border)] mx-1"></div>
          
          {/* Profile Dropdown Container */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileDropdownOpen((prev) => !prev)}
              aria-expanded={profileDropdownOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 sm:gap-3 pl-1 min-h-[44px] cursor-pointer hover:opacity-80 transition-opacity rounded-xl focus:outline-none"
              aria-label={`User menu for ${displayName}`}
            >
              <div className="flex flex-col items-end hidden sm:flex text-right">
                <span className="text-sm font-semibold text-[var(--text-app)] leading-tight">{displayName}</span>
                <span className="text-xs text-[var(--text-app)]/50 leading-tight">Pro Student</span>
              </div>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-tertiary/10 border border-tertiary/20 flex items-center justify-center overflow-hidden shrink-0">
                <User className="text-tertiary w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <ChevronDown
                size={14}
                className={`text-[var(--text-app)]/50 transition-transform hidden sm:block ${
                  profileDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Dropdown Menu */}
            {profileDropdownOpen && (
              <div
                role="menu"
                aria-orientation="vertical"
                className="absolute right-0 mt-2 w-64 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                {/* User info banner */}
                <div className="px-4 py-3 border-b border-[var(--nav-border)]">
                  <p className="text-sm font-bold text-[var(--text-app)] truncate">{displayName}</p>
                  {email && <p className="text-xs text-[var(--text-app)]/60 truncate mt-0.5">{email}</p>}
                  <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary">
                    Pro Scholar
                  </span>
                </div>

                <div className="p-1.5">
                  <Link
                    to="/analytics"
                    role="menuitem"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--text-app)] hover:bg-[var(--text-app)]/5 hover:text-primary transition-colors min-h-[44px]"
                  >
                    <LineChart size={17} className="text-[var(--text-app)]/60" />
                    <span>Analytics & Profile</span>
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      setNewDisplayName(userProfile?.displayName ?? '');
                      setUsernameError(null);
                      setEditUsernameOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--text-app)] hover:bg-[var(--text-app)]/5 transition-colors min-h-[44px] cursor-pointer text-left"
                  >
                    <User size={17} />
                    <span>Edit Username</span>
                  </button>

                  <div className="my-1 border-t border-[var(--nav-border)]"></div>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors min-h-[44px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-left"
                  >
                    {signingOut ? (
                      <Loader2 size={17} className="animate-spin text-red-500" />
                    ) : (
                      <LogOut size={17} />
                    )}
                    <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Drawer / Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[61px] bottom-0 z-40 bg-black/40 backdrop-blur-xs flex flex-col">
          <div className="bg-[var(--card-bg)] border-b border-[var(--nav-border)] p-4 shadow-xl flex flex-col gap-1.5 animate-in slide-in-from-top-2 duration-200">
            {/* Mobile User Profile Header */}
            <div className="flex items-center gap-3 px-4 py-3 mb-2 rounded-xl bg-[var(--text-app)]/5 border border-[var(--nav-border)]">
              <div className="w-10 h-10 rounded-full bg-tertiary/10 border border-tertiary/20 flex items-center justify-center shrink-0">
                <User className="text-tertiary w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[var(--text-app)] truncate">{displayName}</p>
                {email && <p className="text-xs text-[var(--text-app)]/60 truncate">{email}</p>}
              </div>
            </div>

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
            {isHoliday && (
              <>
                <NavLink to="/applications" className={mobileNavLinkClass}>
                  <Compass size={20} />
                  <span>Explore Applications</span>
                </NavLink>
                <NavLink to="/roadmaps" className={mobileNavLinkClass}>
                  <Layers size={20} />
                  <span>My Roadmaps</span>
                </NavLink>
              </>
            )}
            <NavLink to="/analytics" className={mobileNavLinkClass}>
              <LineChart size={20} />
              <span>Analytics</span>
            </NavLink>

            <div className="pt-2 mt-2 border-t border-[var(--nav-border)] space-y-2">
              <InstallPWAButton />

              {/* Theme toggle row (mobile-only) */}
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center gap-3 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-[var(--text-app)]/80 hover:bg-[var(--text-app)]/5 hover:text-[var(--text-app)] transition-colors cursor-pointer"
              >
                {theme === 'light' ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
                )}
                <span>Theme: {theme === 'light' ? 'Light' : 'Dark'}</span>
              </button>

              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
              >
                {signingOut ? (
                  <Loader2 size={20} className="animate-spin text-red-500" />
                ) : (
                  <LogOut size={20} />
                )}
                <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
        </div>
      )}
      {/* Edit Username Modal */}
      {editUsernameOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text-app)]">Edit Username</h3>
              <button
                type="button"
                onClick={() => setEditUsernameOpen(false)}
                className="text-[var(--text-app)]/50 hover:text-[var(--text-app)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder="Enter display name"
              maxLength={100}
              className="w-full rounded-xl border border-[var(--nav-border)] bg-[var(--app-bg)] px-3 py-2 text-sm text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            {usernameError && (
              <p className="text-xs text-red-500">{usernameError}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditUsernameOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-app)]/70 hover:bg-[var(--text-app)]/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingUsername || !newDisplayName.trim()}
                onClick={async () => {
                  setSavingUsername(true);
                  setUsernameError(null);
                  try {
                    const updated = await updateUsername(newDisplayName.trim());
                    updateLocalProfile(updated);
                    setEditUsernameOpen(false);
                  } catch (err) {
                    const message = err instanceof Error ? err.message : 'Failed to update username. Please try again.';
                    setUsernameError(message);
                  } finally {
                    setSavingUsername(false);
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {savingUsername ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
