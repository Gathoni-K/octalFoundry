import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Sparkles,
  Rocket,
  ArrowRight,
  Briefcase,
  Layers,
  Calendar,
  BookOpen,
  Plus,
  RefreshCw,
  Loader2,
  Sun,
  Flame,
} from 'lucide-react';
import { createRoadmap } from '../api/roadmap';
import {
  getCurrentUnits,
  getIndustryRecommendations,
  type CurrentUnit,
  type IndustryApplication,
} from '../api/curriculum';
import { useModeStore } from '../components/useModeStore';

const HOLIDAY_DEFAULT_UNITS = [
  'Full-Stack Web Engineering',
  'Artificial Intelligence & LLMs',
  'Cloud Systems & DevOps',
  'Algorithms & System Design',
];

const FALLBACK_HOLIDAY_TRACKS: IndustryApplication[] = [
  {
    title: 'Autonomous AI Agents & Tool Use',
    category: 'Artificial Intelligence',
    pitch: 'Harness LLMs, embeddings, and MCP servers to build autonomous software agents that can reason and execute real work.',
    connectedUnits: ['AI & LLMs', 'System Design'],
    industryRoles: ['AI Systems Engineer', 'Full-Stack AI Developer'],
  },
  {
    title: 'Production Full-Stack SaaS',
    category: 'Software Engineering',
    pitch: 'Architect and deploy an end-to-end modern web application with auth, database migrations, serverless APIs, and edge caching.',
    connectedUnits: ['Web Engineering', 'Cloud Systems'],
    industryRoles: ['Full-Stack Engineer', 'Product Software Engineer'],
  },
  {
    title: 'High-Throughput Distributed Data Systems',
    category: 'Data & Infrastructure',
    pitch: 'Design real-time event streaming pipelines with Kafka, vector search indexes, and resilient microservice architectures.',
    connectedUnits: ['Cloud Systems', 'Algorithms'],
    industryRoles: ['Distributed Systems Engineer', 'Data Platform Engineer'],
  },
  {
    title: 'Quantitative Trading & Algorithmic FinTech',
    category: 'FinTech',
    pitch: 'Apply mathematical modeling and low-latency backtesting engines to trade assets and evaluate market risk.',
    connectedUnits: ['Algorithms', 'System Design'],
    industryRoles: ['Quantitative Developer', 'FinTech Engineer'],
  },
];

export default function ExploreApplications() {
  const navigate = useNavigate();
  const mode = useModeStore((state) => state.mode);
  const isHoliday = mode === 'Holiday';

  const [units, setUnits] = useState<CurrentUnit[]>([]);
  const [academicTerm, setAcademicTerm] = useState<string | null>(null);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [recommendations, setRecommendations] = useState<IndustryApplication[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [generatingTrack, setGeneratingTrack] = useState<string | null>(null);
  const [customTopic, setCustomTopic] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fetchCurriculumAndRecommendations = useCallback(
    async (forceRefresh = false) => {
      setError(null);

      if (isHoliday) {
        // Holiday Mode: use curated/trending topics to inspire personal projects
        setLoadingRecommendations(true);
        try {
          const recsRes = await getIndustryRecommendations(HOLIDAY_DEFAULT_UNITS, forceRefresh);
          if (recsRes.applications && recsRes.applications.length > 0) {
            setRecommendations(recsRes.applications);
          } else {
            setRecommendations(FALLBACK_HOLIDAY_TRACKS);
          }
        } catch {
          setRecommendations(FALLBACK_HOLIDAY_TRACKS);
        } finally {
          setLoadingRecommendations(false);
        }
        return;
      }

      // Semester Mode: extract from active timetable units
      setLoadingUnits(true);
      try {
        const unitsRes = await getCurrentUnits();
        setUnits(unitsRes.units);
        setAcademicTerm(unitsRes.academicTerm);

        if (unitsRes.units.length > 0) {
          setLoadingRecommendations(true);
          const recsRes = await getIndustryRecommendations(
            unitsRes.units.map((u) => u.name),
            forceRefresh
          );
          setRecommendations(recsRes.applications);
        } else {
          setRecommendations([]);
        }
      } catch (err) {
        console.error('Failed to fetch units or recommendations:', err);
        setError('Could not load industry recommendations right now.');
      } finally {
        setLoadingUnits(false);
        setLoadingRecommendations(false);
      }
    },
    [isHoliday]
  );

  useEffect(() => {
    fetchCurriculumAndRecommendations();
  }, [fetchCurriculumAndRecommendations]);

  const handleGenerateRoadmap = async (topicTitle: string) => {
    if (!topicTitle.trim()) return;
    setGeneratingTrack(topicTitle);
    setError(null);
    try {
      await createRoadmap(topicTitle.trim(), 'industry');
      navigate('/roadmaps');
    } catch (err: unknown) {
      console.error('Failed to create industry roadmap:', err);
      let errorMsg = 'Failed to generate industry roadmap. Please try again.';
      if (err && typeof err === 'object') {
        const anyErr = err as { response?: { data?: { error?: { message?: string } } }; message?: string };
        errorMsg = anyErr.response?.data?.error?.message || anyErr.message || errorMsg;
      }
      setError(errorMsg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setGeneratingTrack(null);
    }
  };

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
                  Holiday Builder Tracks
                </>
              ) : (
                <>
                  <Compass size={13} aria-hidden="true" />
                  Career &amp; Industry Tracks
                </>
              )}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 dark:bg-gray-800 text-[var(--text-app)]/70">
              {isHoliday ? 'Self-Paced' : 'Semester Aligned'}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-app)] mt-2">
            {isHoliday ? 'Explore New Skills & Project Builds' : 'Industry Career Explorer'}
          </h1>
          <p className="text-[var(--text-app)]/60 text-sm mt-1 max-w-2xl leading-relaxed">
            {isHoliday
              ? 'Turn your break into a real build. Select a trending technology track or hands-on career domain to start building production-ready projects.'
              : 'Discover how your current classes translate to high-demand technical careers, and generate a customized roadmap.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/roadmaps')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] text-xs font-bold text-[var(--text-app)] shadow-[var(--card-shadow)] hover:border-primary/50 transition-all cursor-pointer self-start sm:self-center"
        >
          <Layers size={14} className="text-primary" />
          View My Roadmaps
        </button>
      </header>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-xs font-semibold text-red-600 dark:text-red-400 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500/20 text-red-500 font-bold shrink-0">!</span>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-500 hover:text-red-700 dark:hover:text-red-300 font-bold px-2 py-1 rounded-lg hover:bg-red-500/20 transition cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SEMESTER UNITS BAR (SEMESTER MODE ONLY) */}
      {!isHoliday && (
        <div className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-5 sm:p-6 shadow-[var(--card-shadow)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Calendar size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[var(--text-app)]">Your Semester Curriculum</h2>
                <p className="text-xs text-[var(--text-app)]/50">
                  {academicTerm ? `Enrolled Term: ${academicTerm}` : 'Extracted from your uploaded timetable'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchCurriculumAndRecommendations(true)}
              disabled={loadingRecommendations}
              className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-orange-600 transition-colors cursor-pointer self-start sm:self-auto disabled:opacity-40"
            >
              <RefreshCw size={13} className={loadingRecommendations ? 'animate-spin' : ''} />
              Re-analyze Coursework
            </button>
          </div>

          {loadingUnits ? (
            <div className="flex items-center gap-2 text-xs text-[var(--text-app)]/50 py-3">
              <Loader2 size={15} className="animate-spin text-primary" />
              Scanning your active semester units...
            </div>
          ) : units.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 px-4 text-center border border-dashed border-[var(--nav-border)] rounded-xl bg-[var(--bg-app)]/40">
              <BookOpen size={28} className="text-[var(--text-app)]/30 mb-2" />
              <p className="text-sm font-bold text-[var(--text-app)]">No Semester Units Found</p>
              <p className="text-xs text-[var(--text-app)]/50 max-w-md mt-1 mb-4 leading-relaxed">
                Upload your class timetable so our AI can analyze your syllabus and discover industry engineering tracks tailored to your classes.
              </p>
              <button
                type="button"
                onClick={() => navigate('/timetable')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-orange-600 transition-colors shadow-sm cursor-pointer"
              >
                <Calendar size={14} />
                Upload Semester Timetable
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pt-1">
              {units.map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--nav-border)] bg-[var(--bg-app)] text-xs font-medium text-[var(--text-app)]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {u.code ? <strong className="font-semibold text-primary">{u.code}:</strong> : null}
                  {u.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HOLIDAY PROMPT BANNER (HOLIDAY MODE ONLY) */}
      {isHoliday && (
        <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent p-5 sm:p-6 shadow-[var(--card-shadow)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
              <Flame size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-app)]">
                Holiday Build Mode: Focus On Concrete Projects
              </h3>
              <p className="text-xs text-[var(--text-app)]/60 mt-0.5 max-w-xl">
                No classes in session. Pick an ambitious technology stack, follow the phased roadmap, and ship portfolio-ready applications.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchCurriculumAndRecommendations(true)}
            disabled={loadingRecommendations}
            className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-[var(--card-bg)] border border-[var(--nav-border)] text-[var(--text-app)] hover:border-amber-500/50 transition-all cursor-pointer self-start sm:self-center shrink-0 disabled:opacity-40"
          >
            <RefreshCw size={13} className={loadingRecommendations ? 'animate-spin text-amber-500' : 'text-amber-500'} />
            Refresh Project Tracks
          </button>
        </div>
      )}

      {/* AI INDUSTRY CARDS SECTION */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-app)] flex items-center gap-2">
              <Sparkles size={18} className="text-primary" />
              {isHoliday ? 'Featured Holiday Career Tracks' : 'Recommended Career Specializations'}
            </h2>
            <p className="text-xs text-[var(--text-app)]/55 mt-0.5">
              Select any track to generate a tailored, multi-tier learning roadmap.
            </p>
          </div>
        </div>

        {loadingRecommendations ? (
          <div className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-12 text-center shadow-[var(--card-shadow)] flex flex-col items-center justify-center gap-3">
            <Loader2 size={32} className="animate-spin text-primary" />
            <p className="text-sm font-bold text-[var(--text-app)]">
              {isHoliday
                ? 'Synthesizing High-Impact Holiday Project Tracks...'
                : 'Mapping Coursework to Tech Careers...'}
            </p>
            <p className="text-xs text-[var(--text-app)]/50 max-w-sm">
              Our curriculum AI is structuring modern engineering domains with production tools and hands-on challenges.
            </p>
          </div>
        ) : recommendations.length === 0 && !isHoliday && units.length > 0 ? (
          <div className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-8 text-center text-xs text-[var(--text-app)]/50">
            No recommendations generated yet. Click &quot;Re-analyze Coursework&quot; above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((app) => {
              const isGeneratingThis = generatingTrack === app.title;
              return (
                <div
                  key={`${app.category}-${app.title}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-6 shadow-[var(--card-shadow)] hover:border-primary/60 hover:-translate-y-1 hover:shadow-primary/20 transition-all duration-300 relative overflow-hidden"
                >
                  <div className="space-y-4">
                    {/* CATEGORY */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                        {app.category}
                      </span>
                    </div>

                    {/* TITLE & PITCH */}
                    <div>
                      <h3 className="text-lg font-bold text-[var(--text-app)] group-hover:text-primary transition-colors">
                        {app.title}
                      </h3>
                      <p className="text-xs text-[var(--text-app)]/60 mt-2 leading-relaxed">
                        {app.pitch}
                      </p>
                    </div>

                    {/* CONNECTED ENROLLED UNITS (FOUNDATIONAL COURSEWORK BRIDGE) */}
                    {app.connectedUnits && app.connectedUnits.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-[var(--nav-border)]/60">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-app)]/45 flex items-center gap-1">
                          <Layers size={10} className="text-emerald-500" />
                          {isHoliday ? 'Key Technologies' : 'Foundational Coursework → Applied Tech'}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {app.connectedUnits.map((u) => {
                            const [unitName, applied] = u.includes('→')
                              ? u.split('→').map((s) => s.trim())
                              : [u, null];
                            return (
                              <span
                                key={u}
                                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                              >
                                <span className="font-semibold">{unitName}</span>
                                {applied && (
                                  <>
                                    <span className="text-emerald-500/60 font-bold">→</span>
                                    <span className="text-[10px] opacity-80">{applied}</span>
                                  </>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* TARGET ROLES */}
                    {app.industryRoles && app.industryRoles.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-app)]/45 flex items-center gap-1">
                          <Briefcase size={10} /> Target Industry Roles
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {app.industryRoles.map((role) => (
                            <span
                              key={role}
                              className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-[var(--text-app)]/80"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CTA BUTTON */}
                  <button
                    type="button"
                    onClick={() => handleGenerateRoadmap(app.title)}
                    disabled={generatingTrack !== null}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-primary/20 hover:bg-orange-600 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isGeneratingThis ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        Synthesizing your roadmap...
                      </>
                    ) : (
                      <>
                        <Rocket size={14} />
                        Generate Roadmap
                        <ArrowRight size={13} />
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MANUAL CUSTOM TRACK FALLBACK */}
      <div className="rounded-2xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-6 shadow-[var(--card-shadow)] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-[var(--text-app)]">
            {isHoliday
              ? 'Have a specific project idea in mind?'
              : 'Looking for a different tech track?'}
          </h4>
          <p className="text-xs text-[var(--text-app)]/55 mt-0.5">
            Type any programming stack, hobby build, or career domain to generate a roadmap.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder={isHoliday ? 'e.g. Distributed Ray Tracer in Rust' : 'e.g. Distributed Cloud Systems'}
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            className="px-3 py-2 bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-xl text-xs text-[var(--text-app)] outline-none focus:border-primary w-full sm:w-64 min-h-[40px]"
          />
          <button
            type="button"
            onClick={() => handleGenerateRoadmap(customTopic)}
            disabled={!customTopic.trim() || generatingTrack !== null}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-orange-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 min-h-[40px]"
          >
            {generatingTrack === customTopic ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
            Generate
          </button>
        </div>
      </div>
    </div>
  );
}

