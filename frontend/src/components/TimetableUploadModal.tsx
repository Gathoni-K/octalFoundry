import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ArrowRight,
  RefreshCw,
  FolderOpen,
} from 'lucide-react';

export type UploadPhase = 'idle' | 'uploading' | 'processing' | 'success' | 'error';

export interface TimetableUploadModalProps {
  isOpen: boolean;
  phase: UploadPhase;
  file: File | null;
  progress: number; // 0 to 100
  processingStage?: number; // 0 to 3
  errorMessage?: string | null;
  onCancel: () => void;
  onTryAgain: () => void;
  onChooseDifferentFile: () => void;
  onViewTimetable: () => void;
}

const STAGES = [
  { id: 'upload', label: 'Uploading your file…' },
  { id: 'read', label: 'Reading your timetable…' },
  { id: 'clashes', label: 'Checking for clashes…' },
  { id: 'build', label: 'Building your schedule…' },
];

function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export const TimetableUploadModal: React.FC<TimetableUploadModalProps> = ({
  isOpen,
  phase,
  file,
  progress,
  processingStage = 1,
  errorMessage,
  onCancel,
  onTryAgain,
  onChooseDifferentFile,
  onViewTimetable,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState(2);
  const userInteractedRef = useRef(false);
  const autoRedirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-redirect on success (~2 seconds countdown unless user interacts)
  useEffect(() => {
    if (phase !== 'success') {
      return;
    }

    userInteractedRef.current = false;

    // Interval for countdown display
    countdownIntervalRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Auto redirect timer after 2 seconds
    autoRedirectTimerRef.current = setTimeout(() => {
      if (!userInteractedRef.current) {
        onViewTimetable();
      }
    }, 2000);

    return () => {
      if (autoRedirectTimerRef.current) clearTimeout(autoRedirectTimerRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [phase, onViewTimetable]);

  const handleUserInteraction = () => {
    userInteractedRef.current = true;
    if (autoRedirectTimerRef.current) clearTimeout(autoRedirectTimerRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
  };

  // Keyboard accessibility: ESC key handler
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (phase === 'uploading' || phase === 'processing') {
          onCancel();
        } else if (phase === 'error') {
          onChooseDifferentFile();
        } else if (phase === 'success') {
          onViewTimetable();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, phase, onCancel, onChooseDifferentFile, onViewTimetable]);

  if (!isOpen || phase === 'idle') {
    return null;
  }

  const clampedProgress = Math.min(100, Math.max(0, Math.round(progress)));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={() => {
          if (phase === 'uploading' || phase === 'processing') {
            onCancel();
          }
        }}
        aria-hidden="true"
      />

      {/* Modal Dialog Card */}
      <div
        onMouseEnter={handleUserInteraction}
        onTouchStart={handleUserInteraction}
        className="relative z-10 w-full max-w-md bg-[var(--card-bg)] text-[var(--text-app)] border border-[var(--nav-border)] rounded-3xl p-6 sm:p-8 shadow-2xl transition-all animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Top Close / Cancel Button */}
        {(phase === 'uploading' || phase === 'processing') && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel upload"
            className="absolute top-5 right-5 p-2 rounded-xl text-[var(--text-app)]/40 hover:text-[var(--text-app)] hover:bg-[var(--text-app)]/5 transition-colors cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X size={20} />
          </button>
        )}

        {/* ----------------- STATE 1: UPLOADING ----------------- */}
        {phase === 'uploading' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileText size={24} />
              </div>
              <div className="flex-1 min-w-0 pr-6">
                <h2 id="upload-modal-title" className="text-lg font-bold truncate">
                  Uploading Timetable
                </h2>
                <p className="text-xs text-[var(--text-app)]/50 mt-0.5">
                  Preparing your file for scanning
                </p>
              </div>
            </div>

            {/* Progress Bar Container */}
            <div className="space-y-2">
              <div className="w-full bg-[var(--text-app)]/10 rounded-full h-3 overflow-hidden p-0.5 border border-[var(--nav-border)]">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300 ease-out shadow-[0_0_12px_rgba(230,126,34,0.4)]"
                  style={{ width: `${clampedProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-primary font-bold">{clampedProgress}%</span>
                <span className="text-[var(--text-app)]/50 uppercase tracking-wider text-[11px]">
                  Uploading
                </span>
              </div>
            </div>

            {/* File info pill */}
            {file && (
              <div className="p-3.5 bg-[var(--bg-app)]/70 rounded-2xl border border-[var(--nav-border)] flex items-center justify-between gap-3 text-xs">
                <span className="font-medium truncate text-[var(--text-app)]/80 max-w-[220px]">
                  {file.name}
                </span>
                <span className="text-[var(--text-app)]/50 shrink-0 font-mono text-[11px]">
                  {formatBytes(file.size)}
                </span>
              </div>
            )}

            {/* Helper text & Cancel Action */}
            <div className="pt-2 flex flex-col items-center gap-3 text-center">
              <p className="text-xs text-[var(--text-app)]/50 font-medium">
                This usually takes a few seconds.
              </p>
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-semibold text-[var(--text-app)]/60 hover:text-red-500 hover:bg-red-500/10 px-4 py-2.5 rounded-xl transition-all cursor-pointer min-h-[44px] flex items-center justify-center"
              >
                Cancel upload
              </button>
            </div>
          </div>
        )}

        {/* ----------------- STATE 2: PROCESSING ----------------- */}
        {phase === 'processing' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Loader2 size={24} className="animate-spin text-primary" />
              </div>
              <div className="flex-1 min-w-0 pr-6">
                <h2 id="upload-modal-title" className="text-lg font-bold">
                  Analyzing Schedule
                </h2>
                <p className="text-xs text-[var(--text-app)]/50 mt-0.5">
                  Extracting your modules and timeslots
                </p>
              </div>
            </div>

            {/* Staged Stepper List */}
            <div className="p-4 bg-[var(--bg-app)]/70 rounded-2xl border border-[var(--nav-border)] space-y-3.5">
              {STAGES.map((stage, idx) => {
                const isCompleted = idx < processingStage;
                const isActive = idx === processingStage;
                const isUpcoming = idx > processingStage;

                return (
                  <div
                    key={stage.id}
                    className={`flex items-center gap-3 transition-opacity duration-300 ${
                      isUpcoming ? 'opacity-40' : 'opacity-100'
                    }`}
                  >
                    {/* Status Indicator Icon */}
                    <div className="shrink-0">
                      {isCompleted ? (
                        <div className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                          <CheckCircle2 size={16} />
                        </div>
                      ) : isActive ? (
                        <div className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center">
                          <Loader2 size={15} className="animate-spin text-primary" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-[var(--text-app)]/10 border border-[var(--nav-border)] flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-[var(--text-app)]/30" />
                        </div>
                      )}
                    </div>

                    {/* Stage Label */}
                    <span
                      className={`text-xs font-semibold ${
                        isActive
                          ? 'text-primary font-bold'
                          : isCompleted
                          ? 'text-[var(--text-app)]'
                          : 'text-[var(--text-app)]/60'
                      }`}
                    >
                      {stage.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Helper text & Cancel Action */}
            <div className="pt-2 flex flex-col items-center gap-3 text-center">
              <p className="text-xs text-[var(--text-app)]/50 font-medium">
                This usually takes a few seconds.
              </p>
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-semibold text-[var(--text-app)]/60 hover:text-red-500 hover:bg-red-500/10 px-4 py-2.5 rounded-xl transition-all cursor-pointer min-h-[44px] flex items-center justify-center"
              >
                Cancel upload
              </button>
            </div>
          </div>
        )}

        {/* ----------------- STATE 3: SUCCESS ----------------- */}
        {phase === 'success' && (
          <div className="text-center py-2 space-y-6 animate-in fade-in duration-300">
            {/* Animated Checkmark */}
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10 ring-8 ring-emerald-500/5 animate-in zoom-in-75 duration-300">
              <CheckCircle2 size={44} className="stroke-[2.5]" />
            </div>

            <div className="space-y-1.5">
              <h2 id="upload-modal-title" className="text-xl sm:text-2xl font-bold tracking-tight">
                Timetable uploaded successfully
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-app)]/60 max-w-xs mx-auto">
                All classes have been extracted and mapped to your weekly study calendar.
              </p>
            </div>

            {/* Action buttons */}
            <div className="pt-2 space-y-3">
              <button
                type="button"
                onClick={() => {
                  handleUserInteraction();
                  onViewTimetable();
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-primary/25 transition-all hover:scale-[1.01] active:scale-[0.99] min-h-[48px] cursor-pointer"
              >
                <span>View timetable</span>
                <ArrowRight size={18} />
              </button>

              <p className="text-[11px] text-[var(--text-app)]/40 font-medium">
                Auto-viewing in {secondsRemaining}s...
              </p>
            </div>
          </div>
        )}

        {/* ----------------- STATE 4: ERROR ----------------- */}
        {phase === 'error' && (
          <div className="space-y-6 py-1">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0 mt-0.5">
                <AlertCircle size={26} />
              </div>
              <div className="flex-1 min-w-0">
                <h2 id="upload-modal-title" className="text-lg font-bold text-red-600 dark:text-red-400">
                  Upload Unsuccessful
                </h2>
                <p className="text-xs text-[var(--text-app)]/60 mt-1 leading-relaxed">
                  {errorMessage || 'We encountered a problem while processing your timetable file.'}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onTryAgain}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white text-xs sm:text-sm font-bold py-3 px-4 rounded-xl shadow-md shadow-primary/20 transition-all min-h-[44px] cursor-pointer"
              >
                <RefreshCw size={16} />
                <span>Try again</span>
              </button>

              <button
                type="button"
                onClick={onChooseDifferentFile}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[var(--text-app)]/5 hover:bg-[var(--text-app)]/10 text-[var(--text-app)] text-xs sm:text-sm font-semibold py-3 px-4 rounded-xl border border-[var(--nav-border)] transition-all min-h-[44px] cursor-pointer"
              >
                <FolderOpen size={16} />
                <span>Choose a different file</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default TimetableUploadModal;
