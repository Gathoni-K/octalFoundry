import { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowRight, ArrowLeft, Rocket, X, Sparkles } from 'lucide-react';
import OttoAvatar from './OttoAvatar';
import { markOnboarded } from '../api/users';

interface OnboardingModalProps {
  onComplete: (hasOnboarded: boolean) => void;
}

interface TourStep {
  id: string;
  title: string;
  text: string;
  selectors?: string[];
  placement?: 'side' | 'bottom' | 'center';
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'timetable',
    title: 'Upload Your Timetable',
    text: "Hi, I'm OttoAI ε First, head to Timetable to upload a photo of your schedule. I'll read it and find your free study gaps.",
    selectors: ['[data-tour="timetable"]', '[data-tour="timetable-nav"]'],
    placement: 'side',
  },
  {
    id: 'focus-sessions',
    title: 'Instant AI Feedback',
    text: "Next, go to Focus Sessions. Upload your math or code here, and I'll give you instant feedback on your mistakes.",
    selectors: ['[data-tour="focus-sessions"]', '[data-tour="focus-sessions-nav"]'],
    placement: 'side',
  },
  {
    id: 'mode-toggle',
    title: 'Semester vs Holiday Mode',
    text: "When the semester is over, flip this switch to Holiday Mode. I'll help you map the units you just passed to real-world tech careers ε",
    selectors: ['[data-tour="mode-toggle"]', '[data-tour="mode-toggle-sidebar"]'],
    placement: 'bottom',
  },
  {
    id: 'finish',
    title: 'Ready to Build!',
    text: "That's it! You're ready to dive in. Click 'Let's Go!' to start building.",
    placement: 'center',
  },
];

export default function OnboardingModal({ onComplete }: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentStep = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  // Measure target element position
  const updateTargetRect = useCallback(() => {
    if (!currentStep.selectors || currentStep.placement === 'center') {
      setTargetRect(null);
      return;
    }

    let foundEl: HTMLElement | null = null;
    for (const selector of currentStep.selectors) {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el && el.offsetParent !== null) {
        foundEl = el;
        break;
      }
    }

    if (foundEl) {
      const rect = foundEl.getBoundingClientRect();
      setTargetRect(rect);
      foundEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      setTargetRect(null);
    }
  }, [currentStep]);

  useEffect(() => {
    updateTargetRect();
    const handleResize = () => updateTargetRect();
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize, true);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize, true);
    };
  }, [updateTargetRect]);

  // Typewriter effect for Otto's speech
  useEffect(() => {
    setDisplayedText('');
    setIsTyping(true);
    const full = currentStep.text;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayedText(full.slice(0, i));
      if (i >= full.length) {
        clearInterval(interval);
        setIsTyping(false);
      }
    }, 16);
    return () => clearInterval(interval);
  }, [currentStep.text]);

  const handleNext = () => {
    if (isTyping) {
      setDisplayedText(currentStep.text);
      setIsTyping(false);
      return;
    }
    if (!isLast) {
      setStep((s) => s + 1);
    }
  };

  const completeOnboarding = async () => {
    if (finishing) return;
    setFinishing(true);
    setError(null);
    try {
      const result = await markOnboarded();
      onComplete(result.hasOnboarded);
    } catch (err) {
      console.error('Failed to mark onboarding complete:', err);
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save your onboarding progress. Please try again.'
      );
    } finally {
      setFinishing(false);
    }
  };

  // Compute dialog card coordinates
  const cardStyle = useMemo<React.CSSProperties>(() => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

    if (!targetRect || currentStep.placement === 'center' || isMobile) {
      return {
        position: 'fixed',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: 'min(92vw, 420px)',
      };
    }

    if (currentStep.placement === 'side') {
      const left = Math.min(targetRect.right + 24, window.innerWidth - 440);
      const top = Math.max(20, Math.min(targetRect.top - 20, window.innerHeight - 380));
      return {
        position: 'fixed',
        left: `${left}px`,
        top: `${top}px`,
        width: 'min(90vw, 400px)',
      };
    }

    if (currentStep.placement === 'bottom') {
      const top = Math.min(targetRect.bottom + 16, window.innerHeight - 380);
      const left = Math.max(20, Math.min(targetRect.left - 120, window.innerWidth - 440));
      return {
        position: 'fixed',
        left: `${left}px`,
        top: `${top}px`,
        width: 'min(90vw, 400px)',
      };
    }

    return {
      position: 'fixed',
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
      width: 'min(92vw, 420px)',
    };
  }, [targetRect, currentStep.placement]);

  return (
    <section
      className="fixed inset-0 z-50 overflow-hidden"
      aria-label="OttoAI Interactive Onboarding Walkthrough"
    >
      {/* SVG Spotlight Cutout Overlay */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-none transition-all duration-300"
        style={{ zIndex: 50 }}
        aria-hidden="true"
      >
        <defs>
          <mask id="otto-spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left - 6}
                y={targetRect.top - 6}
                width={targetRect.width + 12}
                height={targetRect.height + 12}
                rx={14}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(0, 0, 0, 0.72)"
          mask="url(#otto-spotlight-mask)"
        />
      </svg>

      {/* Pulsing Beacon Ring over highlighted element */}
      {targetRect && (
        <div
          className="fixed pointer-events-none rounded-2xl border-2 border-primary shadow-[0_0_24px_rgba(249,115,22,0.5)] ring-4 ring-primary/20 animate-pulse transition-all duration-300"
          style={{
            zIndex: 51,
            left: `${targetRect.left - 6}px`,
            top: `${targetRect.top - 6}px`,
            width: `${targetRect.width + 12}px`,
            height: `${targetRect.height + 12}px`,
          }}
        />
      )}

      {/* Floating Walkthrough Card */}
      <div
        className="rounded-3xl border border-[var(--nav-border)] bg-[var(--card-bg)] p-5 sm:p-6 shadow-2xl shadow-black/40 animate-in fade-in zoom-in-95 duration-300"
        style={{
          zIndex: 52,
          ...cardStyle,
        }}
      >
        {/* Header: Otto Avatar + Step Indicator + Skip */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--nav-border)]/70">
          <div className="flex items-center gap-3">
            <div className="relative">
              <OttoAvatar size="md" />
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-white">
                <Sparkles size={9} />
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-app)] flex items-center gap-1.5">
                OttoAI
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary font-extrabold border border-primary/20">
                  Step {step + 1} of {TOUR_STEPS.length}
                </span>
              </h3>
              <p className="text-[11px] font-semibold text-primary mt-0.5">{currentStep.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void completeOnboarding()}
            disabled={finishing}
            className="rounded-lg p-1.5 text-[var(--text-app)]/40 hover:text-[var(--text-app)] hover:bg-[var(--nav-border)]/40 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Skip walkthrough"
          >
            <X size={16} />
          </button>
        </div>

        {/* Speech Bubble Body */}
        <div className="my-4 min-h-[75px] rounded-2xl bg-[var(--bg-app)] border border-[var(--nav-border)]/60 p-3.5 sm:p-4">
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-app)] font-medium">
            {displayedText}
            {isTyping && (
              <span className="inline-block w-1.5 h-3.5 bg-primary ml-1 animate-pulse align-middle" />
            )}
          </p>
        </div>

        {/* Progress Dots */}
        <div className="flex items-center justify-center gap-1.5 mb-4">
          {TOUR_STEPS.map((s, i) => (
            <span
              key={s.id}
              className={`inline-block rounded-full transition-all duration-300 ${
                i === step
                  ? 'w-6 h-2 bg-primary shadow-xs shadow-primary/30'
                  : i < step
                  ? 'w-2 h-2 bg-primary/40'
                  : 'w-2 h-2 bg-[var(--nav-border)]'
              }`}
            />
          ))}
        </div>

        {/* Error banner (shown when saving onboarding fails) */}
        {error && (
          <div
            role="alert"
            className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400 font-medium"
          >
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[var(--nav-border)] text-xs font-semibold text-[var(--text-app)]/70 hover:text-[var(--text-app)] hover:border-primary/40 transition-all cursor-pointer"
            >
              <ArrowLeft size={13} />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void completeOnboarding()}
              disabled={finishing}
              className="px-3 py-2 text-xs font-medium text-[var(--text-app)]/45 hover:text-[var(--text-app)] transition-colors cursor-pointer disabled:opacity-50"
            >
              Skip
            </button>
          )}

          <div className="flex-1" />

          {isLast ? (
            <button
              type="button"
              onClick={() => void completeOnboarding()}
              disabled={finishing}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/25 hover:bg-orange-600 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              <Rocket size={14} />
              {finishing ? 'Saving...' : "Let's Go! 🚀"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/25 hover:bg-orange-600 active:scale-[0.98] transition-all cursor-pointer"
            >
              {isTyping ? 'Skip Typing' : 'Next'}
              {!isTyping && <ArrowRight size={13} />}
            </button>
          )}
        </div>

        {/* Skip conversational prompt */}
        <div className="mt-4 pt-3 border-t border-[var(--nav-border)]/50 text-center">
          <p className="text-xs text-[var(--text-app)]/60">
            Should I show you around or{' '}
            <button
              type="button"
              onClick={() => void completeOnboarding()}
              disabled={finishing}
              className="text-primary font-semibold hover:underline cursor-pointer disabled:opacity-50"
            >
              you'll find your way?
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
