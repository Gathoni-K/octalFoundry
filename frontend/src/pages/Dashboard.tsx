import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ModuleCard from '../components/ModuleCard';
import WeekendSprintCard from '../components/WeekendSprintCard';
import ConceptMasteryWidget from '../components/ConceptMasteryWidget';
import MidWeekSyncWidget from '../components/MidWeekSyncWidget';
import { BookOpen, Plus, Home, Rocket, Loader2 } from 'lucide-react';
import { useModeStore } from '../components/useModeStore';
import { getTodaysSyncContent } from '../api/syncContent';
import { getTodaysProbes, getConceptMastery } from '../api/probes';
import type { Probe, ConceptMastery } from '../api/probes';
import { DailyProbeWidget } from '../components/DailyProbeWidget';
import { getActiveRoadmap } from '../api/roadmap';
import { getStudentWeaknesses, type StudentWeaknessItem } from '../api/diagnosis';
import WeaknessProfileWidget from '../components/WeaknessProfileWidget';
import OnboardingModal from '../components/OnboardingModal';
import DashboardSkeleton from '../components/DashboardSkeleton';

import { useAuth } from '../contexts/AuthContext';

interface SyncWidgetItem {
  id: number;
  label: string;
  duration: string;
  done: boolean;
}

const CACHE_KEYS = {
  modules: 'octal_cache_active_modules',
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
  const { userProfile } = useAuth();
  
  const displayName = userProfile?.displayName || userProfile?.email?.split('@')[0] || 'Student';
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const showOnboarding = !onboardingDismissed && userProfile?.hasOnboarded === false;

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

  const [activeModules, setActiveModules] = useState<{ id: string; lessonName: string; progress: number; locked: boolean }[]>(() =>
    getStorage(CACHE_KEYS.modules, [])
  );
  const [modulesLoading, setModulesLoading] = useState(() => !sessionStorage.getItem(CACHE_KEYS.modules));

  const [weaknesses, setWeaknesses] = useState<StudentWeaknessItem[]>(() =>
    getStorage<StudentWeaknessItem[]>(CACHE_KEYS.weaknesses, [])
  );
  const [weaknessesLoading, setWeaknessesLoading] = useState(() => !sessionStorage.getItem(CACHE_KEYS.weaknesses));

  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadDashboardData = useCallback(async () => {
    initMode();

    // PARALLEL EXECUTION: Fire all 5 independent dashboard network calls simultaneously
    const [roadmapRes, syncRes, probesRes, conceptsRes, weaknessesRes] = await Promise.allSettled([
      // 1. Fetch active roadmap with milestones joined in 1 single roundtrip
      getActiveRoadmap("academic", true),
      // 2. Fetch today's sync sprint content
      getTodaysSyncContent(),
      // 3. Fetch daily probe (or deferred background status)
      getTodaysProbes(),
      // 4. Fetch concept mastery breakdown
      getConceptMastery(),
      // 5. Fetch student weaknesses profile
      getStudentWeaknesses(),
    ]);

    // Handle Active Roadmap & Modules (0 network waterfall — milestones included!)
    if (roadmapRes.status === "fulfilled") {
      const roadmap = roadmapRes.value;
      if (roadmap) {
        const milestones = roadmap.milestones ?? [];
        const total = milestones.length;
        const completed = milestones.filter((m) => m.progress === 'completed').length;
        const inProgress = milestones.filter((m) => m.progress === 'inProgress').length;
        const progress = total > 0 ? Math.round(((completed + inProgress * 0.5) / total) * 100) : 0;
        const modules = [{
          id: roadmap.id,
          lessonName: roadmap.topic || 'Your Roadmap',
          progress,
          locked: false,
        }];
        setActiveModules(modules);
        setStorage(CACHE_KEYS.modules, modules);
      } else {
        setActiveModules([]);
        setStorage(CACHE_KEYS.modules, []);
      }
    } else {
      console.error("getActiveRoadmap failed:", roadmapRes.reason);
    }
    setModulesLoading(false);

    // Handle Sync Items
    if (syncRes.status === "fulfilled") {
      const items = syncRes.value;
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
    } else {
      console.error("getTodaysSyncContent failed:", syncRes.reason);
    }
    setSyncLoading(false);

    // Handle Daily Probes (with Deferred AI Generation handling)
    if (probesRes.status === "fulfilled") {
      const result = probesRes.value;
      if (Array.isArray(result)) {
        setProbes(result);
        setStorage(CACHE_KEYS.probes, result);
        setProbeGenerating(false);
      } else if (result && typeof result === "object" && result.status === "pending") {
        // AI is generating probe in background — show spinner just for probe widget without blocking dashboard
        setProbeGenerating(true);
        // Poll once after 3.5s to pick up newly inserted probe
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
    } else {
      console.error("getTodaysProbes failed:", probesRes.reason);
    }
    setProbesLoading(false);

    // Handle Concept Mastery
    if (conceptsRes.status === "fulfilled") {
      setConcepts(conceptsRes.value);
      setStorage(CACHE_KEYS.concepts, conceptsRes.value);
    } else {
      console.error("getConceptMastery failed:", conceptsRes.reason);
    }
    setConceptsLoading(false);

    // Handle Student Weaknesses
    if (weaknessesRes.status === "fulfilled") {
      setWeaknesses(weaknessesRes.value.weaknesses);
      setStorage(CACHE_KEYS.weaknesses, weaknessesRes.value.weaknesses);
    } else {
      console.error("getStudentWeaknesses failed:", weaknessesRes.reason);
    }
    setWeaknessesLoading(false);
  }, [initMode]);

  useEffect(() => {
    if (!userProfile) return;
    void loadDashboardData();

    return () => {
      if (pollTimeoutRef.current) {
        clearTimeout(pollTimeoutRef.current);
      }
    };
  }, [userProfile, loadDashboardData]);

  // If initial load with zero cache, show full Dashboard Skeleton
  const isInitialFullLoading =
    modulesLoading && syncLoading && conceptsLoading && weaknessesLoading && probesLoading;

  if (isInitialFullLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {showOnboarding && (
        <OnboardingModal onDismiss={() => setOnboardingDismissed(true)} />
      )}
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-app)] flex items-center gap-3">
          {mode === 'Holiday' && <Home size={28} className="text-tertiary" />}
          {mode === 'Holiday' ? `Turn your break into real builds, ${displayName}!` : `Welcome back, ${displayName}!`}
        </h1>
        <p className="text-[var(--text-app)]/60 mt-2">
          {mode === 'Holiday'
            ? 'Off campus, master industry tech stacks, explore career specializations, and launch real-world builds.'
            : "Here's what's happening with your studies today."}
        </p>
        <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold ${
          mode === 'Holiday'
            ? 'bg-tertiary/10 text-tertiary'
            : 'bg-primary/10 text-primary'
        }`}>
          {mode} Mode
        </span>
      </header>

      {mode === 'Semester' && (
        <section>
          <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-[var(--text-app)]">
            <span className="w-2 h-6 bg-orange-500 rounded-full"></span>
            Sync & Sprint
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              {syncLoading ? (
                <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 animate-pulse h-64" />
              ) : syncItems.length > 0 && syncWindow === 'weekend' ? (
                <WeekendSprintCard
                  tag="Weekend Foundry Sprint"
                  title={syncItems[0].label}
                  description="Structured deep-dive for your hardest milestone. No distractions."
                  ctaLabel="Begin Sprint"
                />
              ) : syncItems.length > 0 && syncWindow === 'midweek' ? (
                <MidWeekSyncWidget items={syncItems} />
              ) : (
                <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 text-center text-sm text-[var(--text-app)]/40">
                  No sync items for today, check back tomorrow.
                </div>
              )}
            </div>
            {conceptsLoading ? (
              <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 animate-pulse h-48" />
            ) : concepts.length > 0 ? (
              <ConceptMasteryWidget concepts={concepts} />
            ) : (
              <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 text-center text-sm text-[var(--text-app)]/40">
                No active concepts to diagnose right now. Great job!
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
              className="flex items-center gap-2 px-5 py-2.5 bg-tertiary text-white rounded-xl text-sm font-bold cursor-pointer hover:opacity-90 transition shadow-md shadow-tertiary/20">
              <Rocket size={16} />
              Explore Industry Roadmaps
            </button>
          </div>
          <WeaknessProfileWidget weaknesses={weaknesses} loading={weaknessesLoading} />
        </section>
      )}

      <section>
        {modulesLoading ? (
          <>
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-[var(--text-app)]">
              <span className="w-2 h-6 bg-orange-500 rounded-full"></span>
              Active Modules
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl h-40 animate-pulse" />
            </div>
          </>
        ) : activeModules.length > 0 ? (
          <>
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 text-[var(--text-app)]">
              <span className="w-2 h-6 bg-orange-500 rounded-full"></span>
              Active Modules
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeModules.map((module) => (
                <ModuleCard
                  key={module.id}
                  lessonName={module.lessonName}
                  progress={module.progress}
                  locked={module.locked}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 gap-4 border border-dashed border-gray-300 rounded-xl">
            <div className="p-4 bg-gray-100 rounded-full">
              <BookOpen className="w-8 h-8 text-gray-400" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-700">Hey {displayName}, want to hit that project?</h3>
              <p className="text-gray-400 text-sm mt-1">Your modules will show up here once you're enrolled.</p>
            </div>
            <button
            type="button"
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium cursor-pointer hover:bg-orange-600 transition">
              <Plus className="w-4 h-4" />
              Add Module
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;