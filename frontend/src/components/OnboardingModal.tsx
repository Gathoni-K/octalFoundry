import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ArrowRight, ArrowLeft, X } from 'lucide-react';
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
    title: 'Upload your timetable',
    text: "Hi, I'm Otto. First, open Timetable to upload a photo of your schedule or add your classes. I'll find your free study gaps.",
    selectors: ['[data-tour="timetable"]', '[data-tour="timetable-nav"]'],
    placement: 'side',
  },
  {
    id: 'focus-sessions',
    title: 'Check your work',
    text: "Next, go to Focus Sessions. Upload your math or paste your code, and I'll point out where you got stuck.",
    selectors: ['[data-tour="focus-sessions"]', '[data-tour="focus-sessions-nav"]'],
    placement: 'side',
  },
  {
    id: 'mode-toggle',
    title: 'Semester vs. Holiday mode',
    text: "When the semester ends, switch to Holiday mode to see how your courses connect to real-world tech roles and project plans.",
    selectors: ['[data-tour="mode-toggle"]', '[data-tour="mode-toggle-sidebar"]'],
    placement: 'bottom',
  },
  {
    id: 'finish',
    title: 'You are ready',
    text: "That's the tour. Click 'Get started' whenever you're ready.",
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
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const touchStartYRef = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const currentStep = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  // Measure target element position
  const updateTargetRect = useCallback(() => {
    const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
    setIsMobile(mobile);

    if (mobile || !currentStep.selectors || currentStep.placement === 'center') {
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

  // Compute dialog card coordinates (desktop only; mobile uses bottom sheet)
  const cardStyle = useMemo<React.CSSProperties>(() => {
    if (isMobile) {
      return {
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        transform: dragOffsetY > 0 ? `translateY(${dragOffsetY}px)` : undefined,
        transition: dragOffsetY > 0 ? 'none' : undefined,
      };
    }

    if (!targetRect || currentStep.placement === 'center') {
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
  }, [targetRect, currentStep.placement, isMobile, dragOffsetY]);

  return (
    <section
      className="fixed inset-0 z-50 overflow-hidden"
      aria-label="Onboarding walkthrough"
      role="dialog"
      aria-modal="true"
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
                rx={12}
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
          fill="rgba(0, 0, 0, 0.55)"
          mask="url(#otto-spotlight-mask)"
        />
      </svg>

      {/* Highlight ring over target element (desktop) */}
      {targetRect && (
        <div
          className="fixed pointer-events-none rounded-xl border-2 border-primary transition-all duration-300"
          style={{
            zIndex: 51,
            left: `${targetRect.left - 6}px`,
            top: `${targetRect.top - 6}px`,
            width: `${targetRect.width + 12}px`,
            height: `${targetRect.height + 12}px`,
          }}
        />
      )}

      {/* Bottom Sheet (mobile) / Floating Card (desktop) */}
      <div
        onTouchStart={(e) => {
          if (!isMobile || finishing) return;
          touchStartYRef.current = e.touches[0].clientY;
        }}
        onTouchMove={(e) => {
          if (!isMobile || touchStartYRef.current === null || finishing) return;
          const delta = e.touches[0].clientY - touchStartYRef.current;
          if (delta > 0) setDragOffsetY(delta);
        }}
        onTouchEnd={() => {
          if (!isMobile || touchStartYRef.current === null || finishing) return;
          if (dragOffsetY > 90) {
            setDragOffsetY(0);
            touchStartYRef.current = null;
            void completeOnboarding();
            return;
          }
          setDragOffsetY(0);
          touchStartYRef.current = null;
        }}
        className="rounded-t-2xl md:rounded-2xl border-t md:border border-[var(--nav-border)] bg-[var(--card-bg)] p-5 sm:p-6 shadow-lg max-h-[90dvh] overflow-y-auto"
        style={{
          zIndex: 52,
          paddingBottom: isMobile ? 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' : undefined,
          ...cardStyle,
        }}
      >
        {/* Mobile drag handle */}
        <div className="md:hidden flex justify-center pb-3 -mt-2" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[var(--nav-border)]" />
        </div>

        {/* Header: Otto Avatar + Step Indicator + Skip */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--nav-border)]">
          <div className="flex items-center gap-3">
            <OttoAvatar size="md" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-app)] flex items-center gap-2">
                <span>Otto</span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Step {step + 1} of {TOUR_STEPS.length}
                </span>
              </h3>
              <p className="text-xs font-medium text-primary mt-0.5">{currentStep.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void completeOnboarding()}
            disabled={finishing}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-app)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer disabled:opacity-50"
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
                  ? 'w-6 h-2 bg-primary'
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
              className="flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {finishing ? 'Saving...' : 'Get started'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {isTyping ? 'Show text' : 'Next'}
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
