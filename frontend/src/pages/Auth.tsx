import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  GraduationCap,
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Mail,
} from 'lucide-react';
import { signIn, signUp } from '../lib/authClient';
import { supabase } from '../lib/supabaseClient';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../contexts/AuthContext';

interface AuthProps {
  initialMode?: 'login' | 'signup';
}

export default function Auth({ initialMode }: AuthProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { session, loading: authLoading } = useAuth();

  // Derive mode from user interaction, prop, or URL path without cascading effect renders
  const urlMode = location.pathname.includes('signup') ? 'signup' : 'login';
  const [selectedMode, setSelectedMode] = useState<'login' | 'signup' | null>(null);
  const mode = selectedMode ?? initialMode ?? urlMode;

  // If already authenticated, redirect to dashboard
  useEffect(() => {
    if (!authLoading && session) {
      navigate('/dashboard', { replace: true });
    }
  }, [session, authLoading, navigate]);

  // Form states (preserved when switching modes)
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingVerification, setPendingVerification] = useState(false);

  const switchMode = (newMode: 'login' | 'signup') => {
    setSelectedMode(newMode);
    setErrorMessage(null);
    window.history.replaceState(null, '', newMode === 'signup' ? '/signup' : '/login');
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setErrorMessage(null);
    try {
      console.log("Initiating Google OAuth...");
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) throw error;
      if (data?.url) {
        console.log("OAuth authorization URL:", data.url);
      }
      // Browser will redirect to Google via data.url
    } catch (err: unknown) {
      console.error("Google login error:", err);
      const message = err instanceof Error ? err.message : 'Google sign-in failed. Please try again.';
      setErrorMessage(message);
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setErrorMessage('Please enter your full name.');
        return;
      }
      if (password.length < 12) {
        setErrorMessage('Password must be at least 12 characters.');
        return;
      }

      setLoading(true);
      try {
        await supabase.auth.signOut();
        const result = await signUp(email, password, fullName.trim());
        setLoading(false);

        if (!result.success) {
          setErrorMessage(result.errorMessage ?? 'Sign up failed. Please try again.');
          return;
        }

        if (result.requiresEmailConfirmation) {
          setPendingVerification(true);
          return;
        }

        navigate('/dashboard', { replace: true });
      } catch {
        setLoading(false);
        setErrorMessage('An unexpected error occurred during sign up.');
      }
    } else {
      // Login mode
      setLoading(true);
      try {
        const result = await signIn(email, password);
        setLoading(false);

        if (!result.success) {
          setErrorMessage(result.errorMessage ?? 'Invalid email or password.');
          return;
        }

        navigate('/dashboard', { replace: true });
      } catch {
        setLoading(false);
        setErrorMessage('An unexpected error occurred during login.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-app)] flex flex-col justify-between transition-colors">
      {/* Top Floating Bar */}
      <header className="w-full px-4 sm:px-8 py-4 sm:py-6 flex items-center justify-between z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-app)]/70 hover:text-primary transition-colors min-h-[44px]"
        >
          <ArrowLeft size={18} />
          <span>Back to Home</span>
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
        {pendingVerification ? (
          <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] shadow-[var(--card-shadow)] p-8 sm:p-10 rounded-3xl max-w-md w-full text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-5 text-2xl">
              <Mail size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-2">Check your email</h2>
            <p className="text-sm text-[var(--text-app)]/60 mb-2">
              We sent a confirmation link to:
            </p>
            <p className="font-semibold text-primary mb-6 break-all">{email}</p>
            <p className="text-xs text-[var(--text-app)]/50 leading-relaxed mb-8">
              Click the link in your email to activate your account. Once verified, you will be able to log in right away.
            </p>
            <button
              type="button"
              onClick={() => {
                setPendingVerification(false);
                switchMode('login');
              }}
              className="w-full py-3 px-4 rounded-xl font-bold bg-primary text-white hover:bg-primary/90 transition-all min-h-[44px]"
            >
              Proceed to Log In
            </button>
          </div>
        ) : (
          <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Left Column: Brand Story / Scholar Perks (Desktop) */}
            <div className="hidden lg:flex flex-col justify-center px-8 py-12">
              <div className="inline-flex items-center gap-2.5 mb-6">
                <div className="w-11 h-11 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
                  <GraduationCap className="text-white w-7 h-7" />
                </div>
                <span className="text-2xl font-bold tracking-tight text-[var(--text-app)]">
                  Octal<span className="text-primary">Foundry</span>
                </span>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight mb-4 leading-tight">
                {mode === 'login' ? (
                  <>
                    Welcome back to <span className="text-primary">OctalFoundry.</span>
                  </>
                ) : (
                  <>
                    Bridge the gap between <span className="text-primary">classroom and career.</span>
                  </>
                )}
              </h1>

              <p className="text-base text-[var(--text-app)]/70 mb-8 leading-relaxed font-medium">
                {mode === 'login'
                  ? "Your AI study buddy is ready. Upload your latest math or code to get instant feedback, or check your roadmap to see what's next."
                  : 'Stop studying blindly. OctalFoundry reads your timetable, diagnoses your specific weaknesses, and turns your university units into real-world tech skills.'}
              </p>

              <ul className="space-y-3 pt-6 border-t border-[var(--nav-border)] text-sm font-medium text-[var(--text-app)]/80">
                {(mode === 'login'
                  ? [
                      'Instant AI homework feedback',
                      'Discover your knowledge gaps',
                      'Map your classes to tech careers',
                    ]
                  : [
                      'Free for students',
                      'Personalized to your syllabus',
                      'Built-in career roadmaps',
                    ]
                ).map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="text-primary font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Column: Unified Form Card */}
            <div className="flex justify-center">
              <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] shadow-[var(--card-shadow)] rounded-3xl p-6 sm:p-10 w-full max-w-md transition-all">
                {/* Mode Segmented Control Toggle */}
                <div
                  className="grid grid-cols-2 p-1.5 bg-[var(--text-app)]/5 rounded-2xl border border-[var(--nav-border)] mb-6 select-none"
                  role="tablist"
                  aria-label="Authentication Mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => switchMode('login')}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      mode === 'login'
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-[var(--text-app)]/60 hover:text-[var(--text-app)]'
                    }`}
                  >
                    Log In
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signup'}
                    onClick={() => switchMode('signup')}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      mode === 'signup'
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-[var(--text-app)]/60 hover:text-[var(--text-app)]'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                {/* Card Title */}
                <div className="mb-6">
                  <h2 className="text-2xl font-bold tracking-tight text-[var(--text-app)]">
                    {mode === 'login' ? 'Log in to your account' : 'Create your account'}
                  </h2>
                  <p className="text-xs text-[var(--text-app)]/50 mt-1">
                    {mode === 'login'
                      ? 'Enter your credentials below to access your dashboard'
                      : 'Sign up in under 30 seconds to begin practicing'}
                  </p>
                </div>

                {/* Error Banner */}
                {errorMessage && (
                  <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-start gap-2.5 animate-in fade-in duration-150">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span className="flex-1 leading-relaxed">{errorMessage}</span>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-app)]/60 mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        placeholder="Ada Lovelace"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-[var(--nav-border)] bg-[var(--bg-app)] text-[var(--text-app)] text-base placeholder:text-[var(--text-app)]/30 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        required
                        autoComplete="name"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-app)]/60 mb-1.5">
                      Academic Email
                    </label>
                    <input
                      type="email"
                      placeholder="student@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-[var(--nav-border)] bg-[var(--bg-app)] text-[var(--text-app)] text-base placeholder:text-[var(--text-app)]/30 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                      required
                      autoComplete="email"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-app)]/60">
                        Password
                      </label>
                      {mode === 'signup' && (
                        <span className="text-[11px] text-[var(--text-app)]/40">12+ characters</span>
                      )}
                    </div>

                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder={mode === 'signup' ? 'At least 12 characters' : 'Enter your password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-4 py-3 pr-11 rounded-xl border border-[var(--nav-border)] bg-[var(--bg-app)] text-[var(--text-app)] text-base placeholder:text-[var(--text-app)]/30 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                        required
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 px-3.5 flex items-center text-[var(--text-app)]/40 hover:text-[var(--text-app)] transition-colors min-h-[44px]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 bg-primary hover:bg-primary/90 text-white font-bold py-3.5 px-4 rounded-xl shadow-md shadow-primary/20 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>{mode === 'login' ? 'Logging in...' : 'Creating account...'}</span>
                      </>
                    ) : (
                      <span>{mode === 'login' ? 'Log In' : 'Forge My Account'}</span>
                    )}
                  </button>
                </form>

                {/* Subtext toggle prompt */}
                <div className="mt-6 text-center text-xs text-[var(--text-app)]/60">
                  {mode === 'login' ? (
                    <p>
                      Don't have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-bold text-primary hover:underline cursor-pointer ml-1 inline-block"
                      >
                        Sign up for free
                      </button>
                    </p>
                  ) : (
                    <p>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-bold text-primary hover:underline cursor-pointer ml-1 inline-block"
                      >
                        Log in
                      </button>
                    </p>
                  )}
                </div>

                {/* Social Login */}
                <div className="mt-6 pt-6 border-t border-[var(--nav-border)]">
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading || googleLoading}
                    className="w-full py-2.5 px-3 rounded-xl border border-[var(--nav-border)] text-sm font-semibold text-[var(--text-app)] bg-[var(--bg-app)] hover:bg-[var(--text-app)]/5 hover:border-primary/40 transition-all cursor-pointer flex items-center justify-center gap-2.5 min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {googleLoading ? (
                      <Loader2 size={16} className="animate-spin text-primary" />
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#4285F4" d="M44.5 20H24v8.5h11.8C34.7 33.9 29.9 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21c10.5 0 20-7.5 20-21 0-1.4-.1-2.7-.5-4z" />
                        <path fill="#34A853" d="M6.3 14.7l7 5.1C15 16.1 19.2 13 24 13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3 16.1 3 9.3 7.9 6.3 14.7z" />
                        <path fill="#FBBC05" d="M24 45c5.5 0 10.5-1.9 14.4-5.1l-6.7-5.5C29.7 36 27 37 24 37c-5.9 0-10.7-3.9-11.9-9.1l-7 5.4C8.5 41 15.7 45 24 45z" />
                        <path fill="#EA4335" d="M44.5 20H24v8.5h11.8c-.9 2.9-2.8 5.3-5.3 7l6.7 5.5C41.4 37.4 44.5 31.2 44.5 24c0-1.4-.1-2.7-.5-4z" />
                      </svg>
                    )}
                    <span>{googleLoading ? 'Redirecting...' : 'Continue with Google'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full px-4 sm:px-8 py-4 text-center text-xs text-[var(--text-app)]/40">
        © {new Date().getFullYear()} Octal Foundry. Protected by industry-standard encryption.
      </footer>
    </div>
  );
}
