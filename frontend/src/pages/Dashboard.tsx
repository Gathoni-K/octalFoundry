import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ModuleCard from '../components/ModuleCard';
import WeekendSprintCard from '../components/WeekendSprintCard';
import ConceptMasteryWidget from '../components/ConceptMasteryWidget';
import MidWeekSyncWidget from '../components/MidWeekSyncWidget';
import { BookOpen, Plus, Home, Rocket } from 'lucide-react';
import { useModeStore } from '../components/useModeStore';
import { getTodaysSyncContent } from '../api/syncContent';
import { getTodaysProbes, getConceptMastery } from '../api/probes';
import type { Probe, ConceptMastery } from '../api/probes'
import { DailyProbeWidget } from '../components/DailyProbeWidget';
import { getActiveRoadmap, getMilestones } from '../api/roadmap';
import { getStudentWeaknesses, type StudentWeaknessItem } from '../api/diagnosis';
import WeaknessProfileWidget from '../components/WeaknessProfileWidget';
import OnboardingModal from '../components/OnboardingModal';

import { useAuth } from '../contexts/AuthContext';

interface SyncWidgetItem {
  id: number;
  label: string;
  duration: string;
  done: boolean;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const mode = useModeStore((state) => state.mode);
  const initMode = useModeStore((state) => state.initMode);
  const { userProfile } = useAuth();
  
  const displayName = userProfile?.displayName || userProfile?.email?.split('@')[0] || 'Student';
  // Derived: show the onboarding modal for first-time users only. No setState needed —
  // when markOnboarded() is called, the modal sets showDismissed=true to close itself.
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const showOnboarding = !onboardingDismissed && userProfile?.hasOnboarded === false;
  const [syncItems, setSyncItems] = useState<SyncWidgetItem[]>([]);
  const [syncWindow, setSyncWindow] = useState<'midweek' | 'weekend' | null>(null);
  const [syncLoading, setSyncLoading] = useState(true);
  const [probes, setProbes] = useState<Probe[]>([]);
  const [probesLoading, setProbesLoading] = useState(true);
  const [concepts, setConcepts] = useState<ConceptMastery[]>([]);
  const [conceptsLoading, setConceptsLoading] = useState(true);
  const [activeModules, setActiveModules] = useState<{id: string, lessonName: string, progress: number, locked: boolean}[]>([]);
  const [modulesLoading, setModulesLoading] = useState(true);
  const [weaknesses, setWeaknesses] = useState<StudentWeaknessItem[]>([]);
  const [weaknessesLoading, setWeaknessesLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    initMode();

    getActiveRoadmap("academic")
      .then(async (roadmap) => {
        if (!roadmap) {
          setActiveModules([]);
          return;
        }
        const milestones = await getMilestones(roadmap.id);
        const total = milestones.length;
        const completed = milestones.filter(m => m.progress === 'completed').length;
        const inProgress = milestones.filter(m => m.progress === 'inProgress').length;
        let progress = 0;
        if (total > 0) {
          progress = Math.round(((completed + (inProgress * 0.5)) / total) * 100);
        }
        setActiveModules([{
          id: roadmap.id,
          lessonName: roadmap.topic || 'Your Roadmap',
          progress,
          locked: false
        }]);
      })
      .catch((error) => {
        console.error("getActiveRoadmap failed:", error);
        setActiveModules([]);
      })
      .finally(() => setModulesLoading(false));

    getTodaysSyncContent()
      .then((items) => {
        if (items.length > 0) setSyncWindow(items[0].window);
        setSyncItems(
          items.map((item, idx) => ({
            id: idx + 1,
            label: item.milestone.title,
            duration: '5m',
            done: false,
          }))
        );
      })
      .catch((error) => {
        console.error("getTodaysSyncContent failed:", error);
        setSyncItems([]);
      })
      .finally(() => setSyncLoading(false));

    getTodaysProbes()
      .then(setProbes)
      .catch((error) => {
        console.error("getTodaysProbes failed:", error);
        setProbes([]);
      })
      .finally(() => setProbesLoading(false));

    getConceptMastery()
      .then(setConcepts)
      .catch((error) => {
        console.error("getConceptMastery failed:", error);
        setConcepts([]);
      })
      .finally(() => setConceptsLoading(false));

    getStudentWeaknesses()
      .then((res) => setWeaknesses(res.weaknesses))
      .catch((error) => {
        console.error("getStudentWeaknesses failed:", error);
        setWeaknesses([]);
      })
      .finally(() => setWeaknessesLoading(false));
  }, [userProfile, initMode]);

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
            <div className={probes.length > 0 ? "lg:col-span-2" : "lg:col-span-3"}>
              <WeaknessProfileWidget weaknesses={weaknesses} loading={weaknessesLoading} />
            </div>
            {probesLoading ? (
              <div className="lg:col-span-1 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 animate-pulse h-32" />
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