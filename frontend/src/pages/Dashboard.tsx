import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import WeekendSprintCard from '../components/WeekendSprintCard';
import ConceptMasteryWidget from '../components/ConceptMasteryWidget';
import MidWeekSyncWidget from '../components/MidWeekSyncWidget';
import { Home, Compass, Loader2, Calendar, Target } from 'lucide-react';
import { useModeStore } from '../components/useModeStore';
import { getTodaysSyncContent } from '../api/syncContent';
import { getTodaysProbes, getConceptMastery } from '../api/probes';
import type { Probe, ConceptMastery } from '../api/probes';
import { DailyProbeWidget } from '../components/DailyProbeWidget';
import { getStudentWeaknesses, type StudentWeaknessItem } from '../api/diagnosis';
import WeaknessProfileWidget from '../components/WeaknessProfileWidget';
import OnboardingModal from '../components/OnboardingModal';
import OttoAvatar from '../components/OttoAvatar';

import { useAuth } from '../contexts/AuthContext';

interface SyncWidgetItem {
  id: number;
  label: string;
  duration: string;
  done: boolean;
}

const CACHE_KEYS = {
  sync: 'octal_cache_sync_items',
  syncWindow: 'octal_cache_sync_window',
  concepts: 'octal_cache_concepts',
  weaknesses: 'octal_cache_weaknesses',
  probes: 'octal_cache_probes',
};

function getStorage<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setStorage<T>(key: string, value: T): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const mode = useModeStore((state) => state.mode);
  const initMode = useModeStore((state) => state.initMode);
  const { userProfile, session, updateLocalProfile } = useAuth();
  
  // Instant User Greeting: Read name directly from local Supabase session or cache without waiting for DB
  const userMeta = session?.user?.user_metadata;
  const authName =
    userProfile?.displayName ||
    userMeta?.full_name ||
    userMeta?.name ||
    userMeta?.given_name ||
    userProfile?.email?.split('@')[0] ||
    session?.user?.email?.split('@')[0] ||
    'Student';

  const displayName = authName;
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const showOnboarding = !onboardingDismissed && Boolean(userProfile && !userProfile.hasOnboarded);

  // Initialize with cached sessionStorage data for instantaneous 0ms visual hydration
  const [syncItems, setSyncItems] = useState<SyncWidgetItem[]>(() =>
    getStorage<SyncWidgetItem[]>(CACHE_KEYS.sync, [])
  );
  const [syncWindow, setSyncWindow] = useState<'midweek' | 'weekend' | null>(() =>
    getStorage<'midweek' | 'weekend' | null>(CACHE_KEYS.syncWindow, null)
  );
  const [syncLoading, setSyncLoading] = useState(() => !sessionStorage.getItem(CACHE_KEYS.sync));

  const [probes, setProbes] = useState<Probe[]>(() =>
    getStorage<Probe[]>(CACHE_KEYS.probes, [])
  );
  const [probesLoading, setProbesLoading] = useState(() => !sessionStorage.getItem(CACHE_KEYS.probes));
  const [probeGenerating, setProbeGenerating] = useState(false);

  const [concepts, setConcepts] = useState<ConceptMastery[]>(() =>
    getStorage<ConceptMastery[]>(CACHE_KEYS.concepts, [])
  );
  const [conceptsLoading, setConceptsLoading] = useState(() => !sessionStorage.getItem(CACHE_KEYS.concepts));

  const [weaknesses, setWeaknesses] = useState<StudentWeaknessItem[]>(() =>
    getStorage<StudentWeaknessItem[]>(CACHE_KEYS.weaknesses, [])
  );
  const [weaknessesLoading, setWeaknessesLoading] = useState(() => !sessionStorage.getItem(CACHE_KEYS.weaknesses));

  const isAnyWidgetLoading = syncLoading || probesLoading || conceptsLoading || weaknessesLoading;
  const [isWakingUp, setIsWakingUp] = useState(false);

  useEffect(() => {
    if (!isAnyWidgetLoading) {
      setIsWakingUp(false);
      return;
    }
    const timer = setTimeout(() => {
      setIsWakingUp(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, [isAnyWidgetLoading]);

  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Granular parallel fetch: Each widget updates and turns off its skeleton as soon as its own API call returns
  const loadDashboardData = useCallback(() => {
    initMode();

    // 1. Today's Sync Sprint Content
    getTodaysSyncContent()
      .then((items) => {
        if (items.length > 0) {
          setSyncWindow(items[0].window);
          setStorage(CACHE_KEYS.syncWindow, items[0].window);
        }
        const mapped = items.map((item, idx) => ({
          id: idx + 1,
          label: item.milestone.title,
          duration: '5m',
          done: false,
        }));
        setSyncItems(mapped);
        setStorage(CACHE_KEYS.sync, mapped);
      })
      .catch((err) => {
        console.error("getTodaysSyncContent failed:", err);
      })
      .finally(() => {
        setSyncLoading(false);
      });

    // 3. Daily Probes (with Deferred AI Generation handling)
    getTodaysProbes()
      .then((result) => {
        if (Array.isArray(result)) {
          setProbes(result);
          setStorage(CACHE_KEYS.probes, result);
          setProbeGenerating(false);
        } else if (result && typeof result === "object" && result.status === "pending") {
          setProbeGenerating(true);
          pollTimeoutRef.current = setTimeout(async () => {
            try {
              const fresh = await getTodaysProbes();
              if (Array.isArray(fresh) && fresh.length > 0) {
                setProbes(fresh);
                setStorage(CACHE_KEYS.probes, fresh);
              }
            } catch {
              // ignore poll failure
            } finally {
              setProbeGenerating(false);
            }
          }, 3500);
        }
      })
      .catch((err) => {
        console.error("getTodaysProbes failed:", err);
      })
      .finally(() => {
        setProbesLoading(false);
      });

    // 4. Concept Mastery Breakdown
    getConceptMastery()
      .then((data) => {
        setConcepts(data);
        setStorage(CACHE_KEYS.concepts, data);
      })
      .catch((err) => {
        console.error("getConceptMastery failed:", err);
      })
      .finally(() => {
        setConceptsLoading(false);
      });

    // 5. Student Weaknesses Profile
    getStudentWeaknesses()
      .then((data) => {
        setWeaknesses(data.weaknesses);
        setStorage(CACHE_KEYS.weaknesses, data.weaknesses);
      })
      .catch((err) => {
        console.error("getStudentWeaknesses failed:", err);
      })
      .finally(() => {
        setWeaknessesLoading(false);
      });
  }, [initMode]);

  useEffect(() => {
    // Start data fetches immediately on mount without waiting for profile query
    void loadDashboardData();

    return () => {
      if (pollTimeoutRef.current) {
        clearTimeout(pollTimeoutRef.current);
      }
    };
  }, [loadDashboardData]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {showOnboarding && (
        <OnboardingModal
          onComplete={(hasOnboarded) => {
            updateLocalProfile({ hasOnboarded });
            setOnboardingDismissed(true);
          }}
        />
      )}
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-app)] flex items-center gap-2.5">
          {mode === 'Holiday' && <Home size={24} className="text-tertiary" aria-hidden="true" />}
          {mode === 'Holiday' ? `Your break projects, ${displayName}` : `Welcome back, ${displayName}`}
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1.5">
          {mode === 'Holiday'
            ? 'Explore career tracks and work on personal projects between semesters.'
            : "Here is your study plan and progress for today."}
        </p>
      </header>

      {/* Waking Up Otto Notice (appears if widgets loading takes > 3s on Render cold start) */}
      {isWakingUp && isAnyWidgetLoading && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface-accent)] border border-[var(--nav-border)] flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left shadow-sm">
          <div className="p-2.5 rounded-2xl bg-[var(--card-bg)] border border-primary/30 shrink-0 animate-pulse shadow-sm">
            <OttoAvatar size="md" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-bold text-primary flex items-center justify-center sm:justify-start gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
              </span>
              Waking up Otto...
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-app)]/75">
              Your backend server was asleep, this might take up to 30 seconds.
            </p>
          </div>
        </div>
      )}

      {mode === 'Semester' && (
        <section>
          <h2 className="text-lg font-semibold mb-4 text-[var(--text-app)]">
            Today's study plan
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              {syncLoading ? (
                <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl p-6 animate-pulse h-56" />
              ) : syncItems.length > 0 && syncWindow === 'weekend' ? (
                <WeekendSprintCard
                  tag="Weekend study block"
                  title={syncItems[0].label}
                  description="A focused block for your highest-priority topic this week."
                  ctaLabel="Start session"
                  onAction={() => navigate('/focus')}
                />
              ) : syncItems.length > 0 && syncWindow === 'midweek' ? (
                <MidWeekSyncWidget items={syncItems} />
              ) : (
                <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl p-6 shadow-[var(--card-shadow)] flex flex-col items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[var(--text-app)]">No study blocks scheduled today</h3>
                    <p className="text-sm text-[var(--text-muted)]">
                      Once your timetable is added, your daily study blocks and free gaps will appear here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/timetable')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Calendar size={16} aria-hidden="true" />
                    <span>Add your classes</span>
                  </button>
                </div>
              )}
            </div>
            {conceptsLoading ? (
              <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl p-6 animate-pulse h-48" />
            ) : concepts.length > 0 ? (
              <ConceptMasteryWidget concepts={concepts} />
            ) : (
              <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl p-6 shadow-[var(--card-shadow)] flex flex-col items-start justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[var(--text-app)]">Topic progress</h3>
                  <p className="text-sm text-[var(--text-muted)]">
                    Submit a math problem or code snippet to see which concepts need review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/focus')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-[var(--nav-border)] hover:bg-[var(--card-muted)] text-[var(--text-app)] text-sm font-medium transition-colors cursor-pointer"
                >
                  <Target size={16} aria-hidden="true" />
                  <span>Start a session</span>
                </button>
              </div>
            )}
            <div className={(probesLoading || probeGenerating || probes.length > 0) ? "lg:col-span-2" : "lg:col-span-3"}>
              <WeaknessProfileWidget weaknesses={weaknesses} loading={weaknessesLoading} />
            </div>
            {probesLoading ? (
              <div className="lg:col-span-1 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 animate-pulse h-32" />
            ) : probeGenerating ? (
              <div className="lg:col-span-1 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 shadow-[var(--card-shadow)] flex flex-col items-center justify-center text-center space-y-2.5 min-h-[140px]">
                <div className="flex items-center gap-2 text-primary font-bold text-xs">
                  <Loader2 size={15} className="animate-spin text-primary" />
                  <span>Generating daily probe...</span>
                </div>
                <p className="text-[11px] text-[var(--text-app)]/50 max-w-[200px]">
                  OttoAI is crafting a targeted question based on your active units.
                </p>
              </div>
            ) : probes.length > 0 ? (
              <div className="lg:col-span-1 space-y-4">
                {probes.map(probe => (
                  <DailyProbeWidget
                    key={probe.id}
                    probe={probe}
                    onUpdate={(updated) => setProbes(probes.map(p => p.id === updated.id ? updated : p))}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </section>
      )}

      {mode === 'Holiday' && (
        <section className="space-y-6">
          <div className="flex flex-col items-center justify-center py-16 gap-4 border border-dashed border-tertiary/30 rounded-xl bg-tertiary/5">
            <div className="p-4 bg-tertiary/10 rounded-full">
              <Home size={36} className="text-tertiary" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-tertiary">Holiday Mode, Off Campus</h3>
              <p className="text-[var(--text-app)]/40 text-sm mt-1">No lectures, but your personal projects keep moving. Stay on track.</p>
            </div>
            <button 
              type="button"
              onClick={() => navigate('/applications')}
              className="flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-tertiary text-white rounded-lg text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity">
              <Compass size={16} aria-hidden="true" />
              Explore career tracks
            </button>
          </div>
          <WeaknessProfileWidget weaknesses={weaknesses} loading={weaknessesLoading} />
        </section>
      )}
    </div>
  );
};

export default Dashboard;