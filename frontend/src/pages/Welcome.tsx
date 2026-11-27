import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  ArrowRight,
  Upload,
  Bot,
  MessageSquare,
  Calendar,
  Target,
  HeartHandshake,
  BookOpen,
  Rocket,
  Wifi,
  CheckCircle2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import { supabase } from '../lib/supabaseClient';

export default function Welcome() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const isLoggedIn = Boolean(session);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    setDemoError(null);
    try {
      const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
      const res = await fetch(`${baseUrl}/api/auth/demo-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error || `Demo login failed (${res.status})`);
      }
      const { token_hash } = (await res.json()) as { email: string; token_hash: string };
      const { error } = await supabase.auth.verifyOtp({
        token_hash,
        type: 'magiclink',
      });
      if (error) {
        throw error;
      }
      navigate('/dashboard');
    } catch (e) {
      console.error('Demo login failed:', e);
      setDemoError('Demo account is currently unavailable.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-app)] flex flex-col selection:bg-primary/20 selection:text-primary">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[var(--nav-bg)] border-b border-[var(--nav-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
              <GraduationCap className="text-white w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-[var(--text-app)]">
              Octal<span className="text-primary">Foundry</span>
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <ThemeToggle />

            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="bg-primary hover:bg-primary/90 text-white text-sm font-bold px-4 sm:px-5 py-2.5 rounded-xl shadow-md shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98] min-h-[44px] flex items-center gap-2"
              >
                <span>Go to Dashboard</span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-[var(--text-app)]/80 hover:text-primary px-3 py-2 transition-colors min-h-[44px] flex items-center"
                >
                  Log In
                </Link>

                <Link
                  to="/signup"
                  className="bg-primary hover:bg-primary/90 text-white text-sm font-bold px-4 sm:px-5 py-2.5 rounded-xl shadow-md shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98] min-h-[44px] flex items-center gap-2"
                >
                  <span>Sign Up</span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 mb-6">
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--text-app)] leading-[1.15] mb-6">
            Stuck on a math problem or a coding bug?{' '}
            <span className="text-primary block mt-1">We'll check your work instantly.</span>
          </h1>

          <p className="text-lg sm:text-xl text-[var(--text-app)]/70 max-w-3xl mx-auto mb-10 leading-relaxed font-medium">
            OctalFoundry is an AI study buddy that reviews your math and code so you can learn faster.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-primary hover:bg-primary/90 text-white text-base sm:text-lg font-bold px-8 py-4 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:-translate-y-0.5 active:translate-y-0 min-h-[52px]"
              >
                <span>Go to Dashboard</span>
                <ArrowRight size={20} />
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={handleDemoLogin}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[var(--card-bg)] hover:bg-primary/10 text-primary border border-primary/50 hover:border-primary text-base sm:text-lg font-bold px-7 py-4 rounded-2xl shadow-[0_0_20px_rgba(230,126,34,0.15)] hover:shadow-[0_0_30px_rgba(230,126,34,0.3)] transition-all hover:-translate-y-0.5 active:translate-y-0 min-h-[52px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {demoLoading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <>
                      <Sparkles size={18} />
                      <span>Explore Live Demo</span>
                    </>
                  )}
                </button>
                <Link
                  to="/signup"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-primary hover:bg-primary/90 text-white text-base sm:text-lg font-bold px-8 py-4 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:-translate-y-0.5 active:translate-y-0 min-h-[52px]"
                >
                  <span>Sign Up</span>
                  <ArrowRight size={20} />
                </Link>
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-[var(--text-app)]/80 hover:text-[var(--text-app)] bg-[var(--text-app)]/5 hover:bg-[var(--text-app)]/10 text-base font-semibold px-6 py-4 rounded-2xl border border-[var(--nav-border)] transition-all min-h-[52px]"
                >
                  Already have an account? Log in
                </Link>
              </>
            )}
          </div>

          {demoError && (
            <p className="mt-4 text-sm font-medium text-red-500">{demoError}</p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm text-[var(--text-app)]/50 font-medium">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={16} className="text-tertiary" /> Free for students
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={16} className="text-tertiary" /> Works on mobile & desktop
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={16} className="text-tertiary" /> No credit card needed
            </span>
          </div>
        </div>
      </section>

      {/* The Problem Section */}
      <section className="py-12 bg-[var(--card-bg)] border-y border-[var(--nav-border)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-10 rounded-3xl bg-[var(--bg-app)] border border-[var(--nav-border)] shadow-[var(--card-shadow)] text-center relative">
            <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
              💡
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mb-4 text-[var(--text-app)]">
              Why We Built Octal Foundry
            </h2>
            <p className="text-base sm:text-lg text-[var(--text-app)]/80 leading-relaxed max-w-2xl mx-auto font-medium">
              "Sometimes you do a math problem or write code, and it doesn't work. Waiting for a teacher or trying to figure it out alone can be frustrating and slow. We wanted to fix that."
            </p>
          </div>
        </div>
      </section>

      {/* How It Works (The 3 Steps) */}
      <section className="py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Simple & Fast</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-app)] mt-2">
              How It Works
            </h2>
            <p className="text-[var(--text-app)]/60 text-base mt-3">
              Three simple steps to go from completely stuck to totally confident.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-7 shadow-[var(--card-shadow)] relative flex flex-col">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary font-black text-lg flex items-center justify-center mb-5 shrink-0">
                1
              </div>
              <div className="flex items-center gap-2 mb-2">
                <Upload size={20} className="text-primary" />
                <h3 className="text-lg font-bold text-[var(--text-app)]">Submit Your Work</h3>
              </div>
              <p className="text-sm text-[var(--text-app)]/70 leading-relaxed font-medium mt-1">
                Upload a photo of your math, or paste your code.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-7 shadow-[var(--card-shadow)] relative flex flex-col">
              <div className="w-12 h-12 rounded-xl bg-tertiary/10 text-tertiary font-black text-lg flex items-center justify-center mb-5 shrink-0">
                2
              </div>
              <div className="flex items-center gap-2 mb-2">
                <Bot size={20} className="text-tertiary" />
                <h3 className="text-lg font-bold text-[var(--text-app)]">Our AI Checks It</h3>
              </div>
              <p className="text-sm text-[var(--text-app)]/70 leading-relaxed font-medium mt-1">
                The AI acts like a helpful tutor and looks for mistakes.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-7 shadow-[var(--card-shadow)] relative flex flex-col">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-500 font-black text-lg flex items-center justify-center mb-5 shrink-0">
                3
              </div>
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare size={20} className="text-blue-500" />
                <h3 className="text-lg font-bold text-[var(--text-app)]">Get Instant Feedback</h3>
              </div>
              <p className="text-sm text-[var(--text-app)]/70 leading-relaxed font-medium mt-1">
                Chat with the AI to see exactly where you went wrong and how to fix it.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Octal Foundry? (Feature Cards) */}
      <section className="py-16 sm:py-20 bg-[var(--card-bg)] border-y border-[var(--nav-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Built for Real Life</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-app)] mt-2">
              Why Octal Foundry?
            </h2>
            <p className="text-[var(--text-app)]/60 text-base mt-3">
              Studying doesn't have to be overwhelming when you have tools built around your actual week.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-2xl p-7 shadow-[var(--card-shadow)] flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-5 text-2xl">
                📅
              </div>
              <h3 className="text-lg font-bold text-[var(--text-app)] mb-2 flex items-center gap-2">
                <Calendar size={18} className="text-amber-500" />
                Fits Your Timetable
              </h3>
              <p className="text-sm text-[var(--text-app)]/70 leading-relaxed font-medium">
                Upload a photo of your school timetable. We find the free gaps in your week and drop short, relevant practice into them, so you're never guessing what to work on.
              </p>
            </div>

            {/* Card 2 */}
            <div className="bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-2xl p-7 shadow-[var(--card-shadow)] flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-tertiary/10 text-tertiary flex items-center justify-center mb-5 text-2xl">
                🎯
              </div>
              <h3 className="text-lg font-bold text-[var(--text-app)] mb-2 flex items-center gap-2">
                <Target size={18} className="text-tertiary" />
                Real Practice, Not Busywork
              </h3>
              <p className="text-sm text-[var(--text-app)]/70 leading-relaxed font-medium">
                No random tutorials. Every exercise is matched to the unit and topic you're covering that week, so the work you do actually helps you pass your next test.
              </p>
            </div>

            {/* Card 3 */}
            <div className="bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-2xl p-7 shadow-[var(--card-shadow)] flex flex-col">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5 text-2xl">
                🤝
              </div>
              <h3 className="text-lg font-bold text-[var(--text-app)] mb-2 flex items-center gap-2">
                <HeartHandshake size={18} className="text-primary" />
                Help That Doesn't Judge
              </h3>
              <p className="text-sm text-[var(--text-app)]/70 leading-relaxed font-medium">
                Stuck at 11pm? Our AI won't just mark you wrong and move on. It asks the right question to help you find your own mistake, like a patient classmate who's already done the work.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Two Modes for Your Year (Split Layout) */}
      <section className="py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Year-Round Learning</span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-app)] mt-2">
              Two Modes for Your Year
            </h2>
            <p className="text-[var(--text-app)]/60 text-base mt-3">
              Whether you're in the middle of exams or chilling on break, the app adapts to your rhythm.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Left Column: Academic Sync (Semester Mode) */}
            <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-3xl p-8 sm:p-10 shadow-[var(--card-shadow)] flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xl">
                  🏫
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-primary">Semester Mode</span>
                  <h3 className="text-xl sm:text-2xl font-bold text-[var(--text-app)]">
                    Academic Sync
                  </h3>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[var(--text-app)]/70 mb-8 font-medium leading-relaxed">
                Keep up with your classes without burning out. We map out your weekly schedule so you can handle assignments one bite-sized exercise at a time.
              </p>

              <div className="space-y-5 flex-1">
                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-[var(--text-app)]">
                      Snap a Picture, Get a Plan.
                    </h4>
                    <p className="text-xs sm:text-sm text-[var(--text-app)]/60 mt-0.5 leading-relaxed">
                      Upload a photo of your timetable. The app scans your free slots and sets up short practice blocks.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Wifi size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-[var(--text-app)]">
                      Lightweight by Design.
                    </h4>
                    <p className="text-xs sm:text-sm text-[var(--text-app)]/60 mt-0.5 leading-relaxed">
                      Built to run smoothly on bundle data or shaky campus Wi-Fi. Shaky network connections will never lock you out.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-[var(--text-app)]">
                      The Weekend Catch-up.
                    </h4>
                    <p className="text-xs sm:text-sm text-[var(--text-app)]/60 mt-0.5 leading-relaxed">
                      Quick mid-week checkpoints flag where you got stuck. On Saturdays, it gives you targeted practice to patch those gaps.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Holiday Mode (On Break) */}
            <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-3xl p-8 sm:p-10 shadow-[var(--card-shadow)] flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-tertiary/10 text-tertiary flex items-center justify-center text-xl">
                  🚀
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-tertiary">On Break</span>
                  <h3 className="text-xl sm:text-2xl font-bold text-[var(--text-app)]">
                    Holiday Mode
                  </h3>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[var(--text-app)]/70 mb-8 font-medium leading-relaxed">
                Turn your long breaks into real builds. When the semester ends, the app shifts gears to help you build deep, end-to-end projects.
              </p>

              <div className="space-y-5 flex-1">
                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-tertiary/10 text-tertiary flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-[var(--text-app)]">
                      Theory to Building.
                    </h4>
                    <p className="text-xs sm:text-sm text-[var(--text-app)]/60 mt-0.5 leading-relaxed">
                      Your dashboard switches from short weekly class exercises into a workspace for building larger projects.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-tertiary/10 text-tertiary flex items-center justify-center shrink-0 mt-0.5">
                    <Rocket size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-[var(--text-app)]">
                      The Real-World Bridge.
                    </h4>
                    <p className="text-xs sm:text-sm text-[var(--text-app)]/60 mt-0.5 leading-relaxed">
                      We review the units you finished over the term and show you exactly how global tech companies apply those concepts in real life.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-lg bg-tertiary/10 text-tertiary flex items-center justify-center shrink-0 mt-0.5">
                    <Target size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-[var(--text-app)]">
                      Choose Your Own Path.
                    </h4>
                    <p className="text-xs sm:text-sm text-[var(--text-app)]/60 mt-0.5 leading-relaxed">
                      Want to learn something outside your syllabus? Pick any programming topic, and the app instantly spins up a custom path.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-16 sm:py-24 bg-gradient-to-b from-[var(--bg-app)] to-primary/10 border-t border-[var(--nav-border)] text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-app)] mb-4">
            Ready to make studying easier?
          </h2>
          <p className="text-base sm:text-lg text-[var(--text-app)]/70 mb-8 max-w-xl mx-auto font-medium">
            Join other students who use Octal Foundry to master math and code on their own time.
          </p>

          {isLoggedIn ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-3 bg-primary hover:bg-primary/90 text-white text-base sm:text-lg font-bold px-8 py-4 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98] min-h-[52px]"
            >
              <span>Go to Dashboard</span>
              <ArrowRight size={20} />
            </Link>
          ) : (
            <Link
              to="/signup"
              className="inline-flex items-center justify-center gap-3 bg-primary hover:bg-primary/90 text-white text-base sm:text-lg font-bold px-8 py-4 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98] min-h-[52px]"
            >
              <span>Sign Up</span>
              <ArrowRight size={20} />
            </Link>
          )}
        </div>
      </section>

      {/* Simple Footer */}
      <footer className="py-8 border-t border-[var(--nav-border)] bg-[var(--card-bg)] text-xs text-[var(--text-app)]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="text-primary w-4 h-4" />
            <span>© {new Date().getFullYear()} Octal Foundry. Built for students.</span>
          </div>

          <div className="flex items-center gap-6">
            {isLoggedIn ? (
              <Link to="/dashboard" className="hover:text-primary transition-colors">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="hover:text-primary transition-colors">
                  Log In
                </Link>
                <Link to="/signup" className="hover:text-primary transition-colors">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
