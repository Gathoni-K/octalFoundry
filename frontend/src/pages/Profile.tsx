import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  LineChart,
  Compass,
  Layers,
  LogOut,
  ChevronRight,
  Loader2,
  Pencil,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { updateUsername } from '../api/users';
import { supabase } from '../lib/supabaseClient';
import { useModeStore } from '../components/useModeStore';
import { useModuleStore } from '../store/StoreGlobleState';
import { ThemeToggle } from '../components/ThemeToggle';
import StatusBadge from '../components/StatusBadge';
import InstallPWAButton from '../components/InstallPWAButton';
import ResponsiveDialog from '../components/ResponsiveDialog';

const Profile: React.FC = () => {
  const { userProfile, updateLocalProfile } = useAuth();
  const mode = useModeStore((state) => state.mode);
  const isHoliday = mode === 'Holiday';
  const navigate = useNavigate();

  const [editOpen, setEditOpen] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const displayName =
    userProfile?.displayName || userProfile?.email?.split('@')[0] || 'Student';
  const email = userProfile?.email || '';

  const handleOpenEdit = () => {
    setNewDisplayName(userProfile?.displayName ?? '');
    setNameError(null);
    setEditOpen(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDisplayName.trim()) return;
    setSavingName(true);
    setNameError(null);
    try {
      const updated = await updateUsername(newDisplayName.trim());
      updateLocalProfile(updated);
      setEditOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not update your name. Please try again.';
      setNameError(message);
    } finally {
      setSavingName(false);
    }
  };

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
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[var(--text-app)]">Profile</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Manage your account, appearance, and study tools.
        </p>
      </header>

      {/* Account Card */}
      <section className="rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[var(--card-muted)] border border-[var(--nav-border)] flex items-center justify-center shrink-0">
            <User className="text-[var(--text-muted)] w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--text-app)] truncate">{displayName}</h2>
            {email && <p className="text-sm text-[var(--text-muted)] truncate">{email}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={handleOpenEdit}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-[var(--nav-border)] text-sm font-medium text-[var(--text-app)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer shrink-0"
        >
          <Pencil size={14} aria-hidden="true" />
          <span>Edit name</span>
        </button>
      </section>

      {/* Preferences */}
      <section className="rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] divide-y divide-[var(--nav-border)] shadow-[var(--card-shadow)]">
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--text-app)]">Study mode</p>
            <p className="text-xs text-[var(--text-muted)]">
              Switch between semester classes and holiday projects.
            </p>
          </div>
          <StatusBadge />
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[var(--text-app)]">Theme</p>
            <p className="text-xs text-[var(--text-muted)]">Choose light or dark appearance.</p>
          </div>
          <ThemeToggle />
        </div>
      </section>

      {/* More Pages */}
      <section className="rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] divide-y divide-[var(--nav-border)] shadow-[var(--card-shadow)]">
        <Link
          to="/analytics"
          className="flex items-center justify-between p-4 min-h-[52px] hover:bg-[var(--card-muted)] transition-colors"
        >
          <div className="flex items-center gap-3">
            <LineChart size={18} className="text-[var(--text-muted)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-[var(--text-app)]">Study progress</p>
              <p className="text-xs text-[var(--text-muted)]">View your activity and milestone progress.</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-[var(--text-muted)]" aria-hidden="true" />
        </Link>

        {isHoliday && (
          <>
            <Link
              to="/applications"
              className="flex items-center justify-between p-4 min-h-[52px] hover:bg-[var(--card-muted)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <Compass size={18} className="text-[var(--text-muted)]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-[var(--text-app)]">Career tracks</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    See how your courses connect to real-world roles.
                  </p>
                </div>
              </div>
              <ChevronRight size={16} className="text-[var(--text-muted)]" aria-hidden="true" />
            </Link>

            <Link
              to="/roadmaps"
              className="flex items-center justify-between p-4 min-h-[52px] hover:bg-[var(--card-muted)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <Layers size={18} className="text-[var(--text-muted)]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-[var(--text-app)]">My roadmaps</p>
                  <p className="text-xs text-[var(--text-muted)]">Track milestones for your study plans.</p>
                </div>
              </div>
              <ChevronRight size={16} className="text-[var(--text-muted)]" aria-hidden="true" />
            </Link>
          </>
        )}
      </section>

      {/* Install App & Sign Out */}
      <section className="space-y-3 pt-2">
        <InstallPWAButton />

        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] text-sm font-medium text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors cursor-pointer disabled:opacity-50"
        >
          {signingOut ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <LogOut size={16} aria-hidden="true" />
          )}
          <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
        </button>
        <p className="text-center text-xs text-[var(--text-muted)] pt-2">
          Version {__APP_VERSION__}
        </p>
      </section>

      <ResponsiveDialog
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit display name"
        titleId="edit-display-name-title"
        maxWidthClass="md:max-w-sm"
      >
        <form onSubmit={handleSaveName} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-display-name" className="block text-xs font-medium text-[var(--text-muted)]">
              Display name
            </label>
            <input
              id="profile-display-name"
              type="text"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder="Enter your name"
              maxLength={100}
              className="w-full rounded-lg border border-[var(--nav-border)] bg-[var(--bg-app)] px-3 py-2.5 min-h-[44px] text-sm text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          {nameError && <p className="text-xs text-red-600 dark:text-red-400">{nameError}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 min-h-[44px] rounded-lg text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--card-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingName || !newDisplayName.trim()}
              className="px-4 py-2 min-h-[44px] rounded-lg text-sm font-semibold bg-primary hover:bg-primary-hover text-white disabled:opacity-50 cursor-pointer"
            >
              {savingName ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </ResponsiveDialog>
    </div>
  );
};

export default Profile;
