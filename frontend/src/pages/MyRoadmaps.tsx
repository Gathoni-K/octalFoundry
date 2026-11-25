import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Sparkles,
  Rocket,
  CheckCircle2,
  Circle,
  Loader2,
  MapPin,
  Flag,
  Terminal,
  Plus,
  Compass,
  ArrowRight,
  Sun,
} from 'lucide-react';
import {
  getAllActiveRoadmaps,
  getMilestones,
  getPaceCheckpoint,
  setPaceCheckpoint,
  createRoadmap,
  type Roadmap,
  type Milestone,
  type PaceCheckpoint,
} from '../api/roadmap';
import { useModeStore } from '../components/useModeStore';

export default function MyRoadmaps() {
  const navigate = useNavigate();
  const mode = useModeStore((state) => state.mode);
  const isHoliday = mode === 'Holiday';

  const [industryRoadmaps, setIndustryRoadmaps] = useState<Roadmap[]>([]);
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [checkpoint, setCheckpoint] = useState<PaceCheckpoint | null>(null);
  const [loadingRoadmaps, setLoadingRoadmaps] = useState(true);
  const [loadingMilestones, setLoadingMilestones] = useState(false);
  const [settingCheckpoint, setSettingCheckpoint] = useState(false);
  const [customTopic, setCustomTopic] = useState('');
  const [generatingCustom, setGeneratingCustom] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derived active roadmap (industry only)
  const activeRoadmap = industryRoadmaps.find((r) => r.id === selectedRoadmapId) ?? industryRoadmaps[0] ?? null;

  // 1. Fetch all active industry roadmaps (academic roadmaps are never shown here)
  const fetchAllRoadmaps = useCallback(async (selectId?: string) => {
    setLoadingRoadmaps(true);
    try {
      const roadmaps = await getAllActiveRoadmaps('industry');
      const onlyIndustry = roadmaps.filter((r) => r.type === 'industry');
      setIndustryRoadmaps(onlyIndustry);
      if (onlyIndustry.length > 0) {
        if (selectId && onlyIndustry.some((r) => r.id === selectId)) {
          setSelectedRoadmapId(selectId);
        } else {
          setSelectedRoadmapId(onlyIndustry[0].id);
        }
      } else {
        setSelectedRoadmapId(null);
      }
    } catch (err) {
      console.error('Failed to load active industry roadmaps:', err);
      setError('Could not load your roadmaps.');
    } finally {
      setLoadingRoadmaps(false);
    }
  }, []);

  useEffect(() => {
    fetchAllRoadmaps();
  }, [fetchAllRoadmaps]);

  // 2. Fetch milestones & checkpoint when selected roadmap changes
  useEffect(() => {
    if (!activeRoadmap) {
      setMilestones([]);
      setCheckpoint(null);
      return;
    }

    let isSubscribed = true;
    setLoadingMilestones(true);

    Promise.all([
      getMilestones(activeRoadmap.id),
      getPaceCheckpoint(activeRoadmap.id).catch(() => null),
    ])
      .then(([ms, cp]) => {
        if (isSubscribed) {
          setMilestones(ms);
          setCheckpoint(cp);
        }
      })
      .catch((err) => {
        if (isSubscribed) {
          console.error('Failed to load milestones:', err);
        }
      })
      .finally(() => {
        if (isSubscribed) {
          setLoadingMilestones(false);
        }
      });

    return () => {
      isSubscribed = false;
    };
  }, [activeRoadmap]);

  const handleSetCheckpoint = async (milestoneId: string) => {
    if (!activeRoadmap) return;
    setSettingCheckpoint(true);
    try {
      await setPaceCheckpoint(activeRoadmap.id, milestoneId);
      const cp = await getPaceCheckpoint(activeRoadmap.id);
      setCheckpoint(cp);
    } catch (err) {
      console.error('Failed to set pace checkpoint:', err);
    } finally {
      setSettingCheckpoint(false);
    }
  };

  const handleCreateCustomRoadmap = async (topic: string) => {
    if (!topic.trim()) return;
    setGeneratingCustom(true);
    setError(null);
    try {
      const res = await createRoadmap(topic.trim(), 'industry');
      await fetchAllRoadmaps(res.roadmapId);
      setCustomTopic('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Failed to create roadmap:', err);
      setError('Failed to generate roadmap. Please try again.');
    } finally {
      setGeneratingCustom(false);
    }
  };

  // Group milestones by category
  const categorizedMilestones = milestones.reduce<Record<string, Milestone[]>>((acc, m) => {
    const cat = m.category?.trim() || 'Core Curriculum';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(m);
    return acc;
  }, {});

  const totalCompleted = milestones.filter((m) => m.progress === 'completed').length;
  const progressPercent = milestones.length > 0 ? Math.round((totalCompleted / milestones.length) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* HEADER SECTION */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase ${
                isHoliday
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                  : 'bg-primary/10 text-primary border border-primary/20'
              }`}
            >
              {isHoliday ? (
                <>
                  <Sun size={13} aria-hidden="true" />
                  Holiday Learning Paths
                </>
              ) : (
                <>
                  <Layers size={13} aria-hidden="true" />
                  Structured Roadmaps
                </>
              )}
            </span>
            {activeRoadmap && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {activeRoadmap.type === 'industry' ? 'Industry Track' : 'Academic Degree'}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-app)] mt-2">
            {activeRoadmap ? activeRoadmap.topic : 'My Learning Roadmaps'}
          </h1>
          <p className="text-[var(--text-app)]/60 text-sm mt-1 max-w-2xl leading-relaxed">
            {isHoliday
              ? 'Turn your break into a real build. Track your milestones, master production tools, and complete hands-on challenges.'
              : 'Your personalized learning path, connecting semester course fundamentals with modern industry tools and hands-on projects.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/applications')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] text-xs font-bold text-[var(--text-app)] shadow-[var(--card-shadow)] hover:border-primary/50 transition-all cursor-pointer self-start sm:self-center"
        >
          <Compass size={14} className="text-primary" />
          {isHoliday ? 'Explore New Skills' : 'Explore Applications'}
        </button>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* MULTI-ROADMAP SWITCHER (ONLY FOR INDUSTRY TRACKS, WHEN 2+ EXIST) */}
      {industryRoadmaps.length > 1 && (
        <div className="flex items-center gap-2 flex-wrap rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-4 shadow-[var(--card-shadow)]">
          <span className="text-xs font-bold text-[var(--text-app)]/50 uppercase tracking-wider flex items-center gap-1.5 mr-1">
            <Layers size={13} className="text-primary" />
            Your Tracks:
          </span>
          {industryRoadmaps.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRoadmapId(r.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1.5 ${
                selectedRoadmapId === r.id
                  ? 'bg-primary text-white border-primary shadow-sm shadow-primary/30'
                  : 'bg-[var(--bg-app)] text-[var(--text-app)] border-[var(--nav-border)] hover:border-primary/50'
              }`}
            >
              <span>{r.topic}</span>
              <span
                className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-bold ${
                  selectedRoadmapId === r.id
                    ? 'bg-white/20 text-white'
                    : 'bg-black/5 dark:bg-white/5 text-[var(--text-app)]/50'
                }`}
              >
                Industry
              </span>
            </button>
          ))}
        </div>
      )}

      {/* ROADMAP CONTENT */}
      {loadingRoadmaps ? (
        <div className="space-y-6">
          <div className="h-28 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {['skeleton-1', 'skeleton-2', 'skeleton-3', 'skeleton-4'].map((id) => (
              <div key={id} className="h-56 rounded-2xl bg-[var(--card-bg)] border border-[var(--nav-border)] animate-pulse" />
            ))}
          </div>
        </div>
      ) : !activeRoadmap ? (
        /* EMPTY STATE: NO ACTIVE ROADMAPS */
        <div className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-8 sm:p-12 text-center shadow-[var(--card-shadow)] space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Rocket size={28} />
          </div>

          <div className="space-y-2 max-w-md mx-auto">
            <h3 className="text-lg font-bold text-[var(--text-app)]">
              {isHoliday ? 'No Active Holiday Roadmaps' : 'No Active Learning Roadmaps'}
            </h3>
            <p className="text-xs text-[var(--text-app)]/60 leading-relaxed">
              {isHoliday
                ? 'Generate a custom project roadmap below or explore curated industry applications to kickstart your holiday building.'
                : 'Select an application from your semester coursework, or enter a custom technical track to begin.'}
            </p>
          </div>

          {/* QUICK TOPIC GENERATION INPUT */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto pt-2">
            <input
              type="text"
              placeholder={isHoliday ? 'e.g. Distributed Ray Tracer in Rust' : 'e.g. Machine Learning Engineer'}
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              className="px-3.5 py-2.5 bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-xl text-xs text-[var(--text-app)] outline-none focus:border-primary w-full min-h-[42px]"
            />
            <button
              type="button"
              onClick={() => handleCreateCustomRoadmap(customTopic)}
              disabled={!customTopic.trim() || generatingCustom}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-orange-600 transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed shrink-0 w-full sm:w-auto min-h-[42px]"
            >
              {generatingCustom ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Plus size={13} />
                  Generate
                </>
              )}
            </button>
          </div>

          <div className="pt-4 border-t border-[var(--nav-border)]/60">
            <button
              type="button"
              onClick={() => navigate('/applications')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:text-orange-600 transition-colors cursor-pointer"
            >
              <Compass size={14} />
              Browse Recommended Career Applications
              <ArrowRight size={12} />
            </button>
          </div>
        </div>
      ) : (
        /* ROADMAP.SH-STYLE RENDERER */
        <div className="space-y-8">
          {/* TRACK OVERVIEW CARD */}
          <div className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-6 shadow-[var(--card-shadow)] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  <Layers size={10} />
                  Sequential Milestone Graph
                </span>
                {checkpoint && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 bg-orange-500/10 border border-orange-500/25 px-2.5 py-0.5 rounded-full">
                    <MapPin size={11} />
                    Current Pace Checkpoint: Step {checkpoint.checkpointMilestoneOrder}
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-extrabold text-[var(--text-app)]">
                {activeRoadmap.topic}
              </h2>
              <p className="text-xs text-[var(--text-app)]/55 max-w-xl leading-relaxed">
                Follow the sequential milestones below. Master production tools, solve the hands-on project challenges, and set checkpoints to pace your learning.
              </p>
            </div>

            {/* PROGRESS RADIAL / BAR */}
            <div className="flex flex-col sm:items-end justify-center gap-1 shrink-0 bg-[var(--bg-app)]/60 border border-[var(--nav-border)] p-4 rounded-xl">
              <span className="text-xs font-bold text-[var(--text-app)]">
                {totalCompleted} of {milestones.length} Milestones Completed
              </span>
              <div className="w-48 bg-gray-200 dark:bg-gray-700 h-2 rounded-full overflow-hidden mt-1">
                <div
                  className="bg-primary h-full transition-all duration-500 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-[10px] font-bold text-[var(--text-app)]/50 mt-0.5">
                {progressPercent}% Mastery Achieved
              </span>
            </div>
          </div>

          {/* ROADMAP.SH CATEGORIZED TIMELINE */}
          {loadingMilestones ? (
            <div className="p-12 text-center text-xs text-[var(--text-app)]/50 flex flex-col items-center justify-center gap-2">
              <Loader2 size={24} className="animate-spin text-primary" />
              Loading milestones...
            </div>
          ) : (
            <div className="space-y-10">
              {Object.entries(categorizedMilestones).map(([category, catMilestones], catIndex) => (
                <section key={category} className="space-y-4">
                  {/* CATEGORY SECTION HEADER */}
                  <div className="flex items-center gap-3 border-b border-[var(--nav-border)] pb-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white text-xs font-bold">
                      {catIndex + 1}
                    </div>
                    <div>
                      <h3 className="text-base font-bold uppercase tracking-wide text-[var(--text-app)]">
                        {category}
                      </h3>
                      <p className="text-[11px] text-[var(--text-app)]/50">
                        {catMilestones.length} milestone{catMilestones.length === 1 ? '' : 's'} in this phase
                      </p>
                    </div>
                  </div>

                  {/* MILESTONE CARDS IN THIS TIER */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 relative">
                    {catMilestones.map((milestone) => {
                      const isCheckpoint = checkpoint?.checkpointMilestoneId === milestone.id;
                      const isCompleted = milestone.progress === 'completed';
                      const isInProgress = milestone.progress === 'inProgress';

                      return (
                        <div
                          key={milestone.id}
                          className={`relative flex flex-col justify-between rounded-2xl border bg-[var(--card-bg)] p-5 shadow-[var(--card-shadow)] gap-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-primary/20 ${
                            isCheckpoint
                              ? 'border-orange-500 ring-2 ring-orange-500/20'
                              : 'border-[var(--nav-border)]'
                          }`}
                        >
                          {/* TOP PILL BADGES */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                                {milestone.order}
                              </span>
                              <h4 className="font-bold text-sm text-[var(--text-app)] leading-snug">
                                {milestone.title}
                              </h4>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                                isCompleted
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                  : isInProgress
                                  ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20'
                                  : 'bg-gray-100 dark:bg-gray-800 text-[var(--text-app)]/50'
                              }`}
                            >
                              {isCompleted ? (
                                <CheckCircle2 size={11} />
                              ) : isInProgress ? (
                                <Loader2 size={11} className="animate-spin" />
                              ) : (
                                <Circle size={11} />
                              )}
                              {milestone.progress === 'completed'
                                ? 'Completed'
                                : milestone.progress === 'inProgress'
                                ? 'In Progress'
                                : 'Pending'}
                            </span>
                          </div>

                          {/* DESCRIPTION */}
                          <p className="text-xs text-[var(--text-app)]/65 leading-relaxed">
                            {milestone.description}
                          </p>

                          {/* TECH STACK / TOOLS BADGES */}
                          {milestone.tools && milestone.tools.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-app)]/45 flex items-center gap-1">
                                <Terminal size={10} /> Production Tech Stack
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {milestone.tools.map((tool) => (
                                  <span
                                    key={tool}
                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-gray-950 text-gray-200 border border-white/10 shadow-xs"
                                  >
                                    <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
                                    {tool}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* PROJECT CHALLENGE BOX */}
                          {milestone.projectIdea && (
                            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-1 text-xs">
                              <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400 text-[11px]">
                                <Rocket size={13} className="text-amber-500 shrink-0" />
                                <span>Hands-on Project Challenge</span>
                              </div>
                              <p className="text-[11px] text-[var(--text-app)]/75 leading-relaxed pl-4">
                                {milestone.projectIdea}
                              </p>
                            </div>
                          )}

                          {/* CARD FOOTER ACTIONS */}
                          <div className="flex items-center justify-between pt-2 border-t border-[var(--nav-border)]/60 text-xs">
                            {isCheckpoint ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 dark:text-orange-400">
                                <MapPin size={12} />
                                Current Pace Checkpoint
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetCheckpoint(milestone.id)}
                                disabled={settingCheckpoint}
                                className="text-xs font-semibold text-primary hover:text-orange-600 disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
                              >
                                <Flag size={11} />
                                Set as Checkpoint
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* BOTTOM CUSTOM ROADMAP GENERATOR */}
          <div className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-6 shadow-[var(--card-shadow)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--text-app)] flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                Want to build another track?
              </h4>
              <p className="text-xs text-[var(--text-app)]/55 mt-0.5">
                Type any technology, framework, or career role to generate another active roadmap.
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="text"
                placeholder={isHoliday ? 'e.g. Real-Time Chat Engine' : 'e.g. Distributed Cloud Systems'}
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="px-3 py-2 bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-xl text-xs text-[var(--text-app)] outline-none focus:border-primary w-full sm:w-64 min-h-[40px]"
              />
              <button
                type="button"
                onClick={() => handleCreateCustomRoadmap(customTopic)}
                disabled={!customTopic.trim() || generatingCustom}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-orange-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 min-h-[40px]"
              >
                {generatingCustom ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

