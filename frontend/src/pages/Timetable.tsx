import React, { useState, useEffect, useRef } from "react";
import {
  Upload,
  CalendarDays,
  FileText,
  HelpCircle,
  CheckCircle,
  Calendar,
  SlidersHorizontal,
  MoreVertical,
  Clock,
  Zap,
  Loader2,
  Plus,
} from "lucide-react";
import { useModuleStore } from "../store/StoreGlobleState";
import { handleUpload as uploadTimetable } from "../features/timetable/uploadTimetable";
import { getTimetableImageUrl } from "../api/timetable";
import { apiClient } from "../lib/apiClient";
import { getTodaysTimetable, getMyTimetableEntries, type TodayEntry } from "../api/timetable";
import { getTodaysSyncContent, type SyncContentItem } from "../api/syncContent";
import { ApiError } from "../lib/apiClient";
import TimetableUploadModal, { type UploadPhase } from "../components/TimetableUploadModal";
import { TimetableReviewCard } from "../components/timetable/TimetableReviewCard";
import { AddUnitModal } from "../components/timetable/AddUnitModal";
import { BulkConfirmBanner } from "../components/timetable/BulkConfirmBanner";
import { sortReviewModules } from "../lib/timetableHelpers";

const getBorderColor = (type: string) => {
  switch (type) {
    case 'lecture': return 'border-l-primary'
    case 'tutorial': return 'border-l-emerald-500'
    case 'lab': return 'border-l-blue-400'
    case 'seminar': return 'border-l-purple-400'
    default: return 'border-l-gray-300'
  }
}

const getTagStyle = (type: string) => {
  switch (type) {
    case 'lecture': return 'bg-primary/10 text-primary'
    case 'tutorial': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
    case 'lab': return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
    case 'seminar': return 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
    default: return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
  }
}

function formatTime(time: string): string {
  const [hourStr, minuteStr] = time.split(':')
  const hour = parseInt(hourStr, 10)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 === 0 ? 12 : hour % 12
  return `${displayHour}:${minuteStr} ${suffix}`
}

const ERROR_MESSAGE_MAP: Record<string, string> = {
  EMPTY_EXTRACTION: "We couldn't read any classes from that image. Try a clearer, well-lit photo with sharp text.",
  STORAGE_UPLOAD_ERROR: "Unable to upload your file to storage. Please check your internet connection and try again.",
  STORAGE_ERROR: "Unable to access the storage bucket. Please try again.",
  TIMETABLE_PROCESSING_ERROR: "Something went wrong while parsing the timetable. Please try again.",
  INVALID_RESPONSE: "Received an invalid response from our parsing engine. Please try again.",
  RATE_LIMIT: "You're uploading too fast. Please wait a moment before trying again.",
  UNSUPPORTED_TYPE: "Only image files (PNG, JPEG) are supported right now.",
  FILE_TOO_LARGE: "File exceeds the 10MB limit. Please choose a smaller file.",
  AUTH_ERROR: "You must be logged in to upload a timetable.",
};

const Timetable = () => {
  const [file, setFile] = useState<File | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingStage, setProcessingStage] = useState(0);
  const [uploadError, setUploadError] = useState<{ code: string; message: string } | null>(null);
  const [todayEntries, setTodayEntries] = useState<TodayEntry[]>([]);
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayDay, setTodayDay] = useState('');
  const [nextSync, setNextSync] = useState<SyncContentItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxLoading, setLightboxLoading] = useState(false);
  const [lightboxError, setLightboxError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stageIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const modules = useModuleStore((state) => state.modules);
  const setModules = useModuleStore((state) => state.setModules);

  // Clean up any running intervals on unmount
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (stageIntervalRef.current) clearInterval(stageIntervalRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  // On mount: hydrate the module store from the database so entries persist across sign-outs
  useEffect(() => {
    getMyTimetableEntries()
      .then((entries) => {
        if (entries.length > 0) {
          setModules(entries);
        }
      })
      .catch(() => {
        // Not fatal — user may not have uploaded a timetable yet
      });
  }, [setModules]);

  useEffect(() => {
    if (!uploadError) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUploadError(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [uploadError]);

  useEffect(() => {
    getTodaysTimetable()
      .then((res) => {
        setTodayDay(res.day);
        setTodayEntries(res.entries);
      })
      .catch(() => setTodayEntries([]))
      .finally(() => setTodayLoading(false));

    getTodaysSyncContent()
      .then((items) => {
        if (items.length > 0) {
          setNextSync(items[0]);
        }
      })
      .catch(() => setNextSync(null));
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    setUploaded(false);
    setUploadError(null);
  };

  const handleStartUpload = async (targetFile?: File | null) => {
    const fileToUpload = targetFile || file;
    if (!fileToUpload) {
      setUploadError({
        code: "NO_FILE",
        message: "Please choose a timetable file to upload.",
      });
      setUploadPhase("error");
      return;
    }

    // Cancel any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setUploadError(null);
    setUploadPhase("uploading");
    setUploadProgress(10);
    setProcessingStage(0);

    // Smooth progress simulation during upload
    let currentPct = 10;
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    progressIntervalRef.current = setInterval(() => {
      currentPct += Math.floor(Math.random() * 12) + 6;
      if (currentPct >= 95) {
        currentPct = 95;
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      }
      setUploadProgress(currentPct);
    }, 220);

    try {
      const success = await uploadTimetable(fileToUpload, {
        signal: controller.signal,
        onProgress: (pct) => {
          if (pct >= 100) {
            if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
            setUploadProgress(100);
            setUploadPhase("processing");
            setProcessingStage(1); // Stage 1: 'Reading your timetable…'

            // Smoothly progress through analysis stages
            if (stageIntervalRef.current) clearInterval(stageIntervalRef.current);
            stageIntervalRef.current = setInterval(() => {
              setProcessingStage((prev) => (prev < 3 ? prev + 1 : prev));
            }, 900);
          } else {
            setUploadProgress(pct);
          }
        },
      });

      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (stageIntervalRef.current) clearInterval(stageIntervalRef.current);

      if (success) {
        setProcessingStage(3); // Stage 3: 'Building your schedule…'
        setUploadPhase("success");
        setUploaded(true);
      }
    } catch (err: unknown) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      if (stageIntervalRef.current) clearInterval(stageIntervalRef.current);

      if (controller.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
        setUploadPhase("idle");
        return;
      }

      let code = "UNKNOWN_ERROR";
      let customMsg = "";
      if (err instanceof ApiError) {
        code = err.code;
        customMsg = err.message;
      } else if (err && typeof err === "object") {
        const maybeError = err as { code?: unknown; message?: unknown; error?: { code?: unknown; message?: unknown } };
        if (typeof maybeError.code === "string") code = maybeError.code;
        if (typeof maybeError.message === "string") customMsg = maybeError.message;
      }

      const baseMessage =
        ERROR_MESSAGE_MAP[code] ||
        customMsg ||
        "Upload failed. We couldn't read the new timetable.";
      const message =
        modules.length > 0 && !baseMessage.includes("previous schedule")
          ? `${baseMessage} Your previous schedule has been kept.`
          : baseMessage;
      setUploadError({ code, message });
      setUploadPhase("error");
    }
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    if (stageIntervalRef.current) clearInterval(stageIntervalRef.current);
    setUploadPhase("idle");
    setUploadProgress(0);
  };

  const handleTryAgain = () => {
    if (file) {
      handleStartUpload(file);
    } else {
      handleChooseDifferentFile();
    }
  };

  const handleChooseDifferentFile = () => {
    handleCancelUpload();
    setFile(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleViewTimetable = () => {
    setUploadPhase("idle");
    setUploaded(true);
    const scheduleEl = document.getElementById("today-schedule-section");
    if (scheduleEl) {
      scheduleEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="p-8 space-y-10 animate-in fade-in duration-700">
      <header>
        <h1 className="text-3xl font-bold flex items-center gap-3 text-[var(--text-app)]">
          <CalendarDays size={32} className="text-primary" />
          Timetable
        </h1>
        <p className="text-[var(--text-app)]/60 mt-2">Upload and manage your academic schedule.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        <div className="space-y-6">

          {uploaded ? (
            <div className="bg-green-50 border-2 border-green-400 p-10 rounded-2xl text-center space-y-4 animate-in fade-in duration-500">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle size={36} className="text-green-500" />
              </div>
              <h2 className="text-xl font-bold text-green-700">Timetable Uploaded!</h2>
              <p className="text-green-600 text-sm">{file?.name} was uploaded successfully.</p>
              <button
              type="button"
                onClick={() => { setFile(null); setUploaded(false); }}
                className="mt-2 text-sm font-bold text-green-600 underline cursor-pointer"
              >
                Upload a different file
              </button>
            </div>
          ) : (
            <div className="bg-[var(--card-bg)] border-2 border-dashed border-[var(--nav-border)] p-10 rounded-2xl text-center shadow-[var(--card-shadow)] group hover:border-primary/50 transition-colors">
              {modules.length > 0 && (
                <p className="mb-4 text-xs font-medium text-amber-600 dark:text-amber-400">
                  Note: Uploading a new timetable will replace your current schedule.
                </p>
              )}
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Upload size={28} className="text-primary" />
              </div>
              <p className="text-lg font-semibold mb-2">Drop your timetable here</p>
              <p className="text-sm text-[var(--text-app)]/40 mb-6">Supports PNG, JPEG (max 10MB)</p>

              <label htmlFor="timetable-file-input" className="cursor-pointer">
                <span className="bg-primary text-white px-8 py-3 rounded-xl font-bold hover:brightness-110 transition-all inline-block shadow-lg shadow-primary/20 active:scale-95">
                  {file ? "Change File" : "Select File"}
                </span>
                <input
                  ref={fileInputRef}
                  id="timetable-file-input"
                  type="file"
                  accept=".png,.jpeg,.jpg"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {file && (
                <div className="mt-6 p-4 bg-primary/5 rounded-lg flex items-center justify-center gap-3 animate-in slide-in-from-top-2">
                  <FileText size={16} className="text-primary" />
                  <span className="text-sm font-medium truncate max-w-[200px]">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => handleStartUpload()}
                    disabled={uploadPhase !== 'idle'}
                    className="text-xs font-bold text-primary underline ml-4 uppercase disabled:opacity-50 cursor-pointer min-h-[44px] flex items-center"
                  >
                    Upload Now
                  </button>
                </div>
              )}
            </div>
          )}

          <TimetableUploadModal
            isOpen={uploadPhase !== 'idle'}
            phase={uploadPhase}
            file={file}
            progress={uploadProgress}
            processingStage={processingStage}
            errorMessage={uploadError?.message}
            onCancel={handleCancelUpload}
            onTryAgain={handleTryAgain}
            onChooseDifferentFile={handleChooseDifferentFile}
            onViewTimetable={handleViewTimetable}
          />

          <div id="today-schedule-section" className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 shadow-[var(--card-shadow)] scroll-mt-24">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--text-app)]">
                <Calendar size={20} className="text-primary" />
                Today's Schedule
                {todayDay && (
                  <span className="text-xs font-normal text-[var(--text-app)]/40 capitalize ml-1">, {todayDay}</span>
                )}
              </h2>
              <div className="flex items-center gap-1 text-[var(--text-app)]/40">
                <button type="button" className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-[var(--text-app)] transition-colors rounded-lg">
                  <SlidersHorizontal size={16} />
                </button>
                <button type="button" className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:text-[var(--text-app)] transition-colors rounded-lg">
                  <MoreVertical size={16} />
                </button>
              </div>
            </div>

            {todayLoading ? (
              <div className="flex items-center justify-center py-10 gap-2 text-[var(--text-app)]/40">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Loading today's classes...</span>
              </div>
            ) : todayEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
                <Calendar size={32} className="text-[var(--text-app)]/20" />
                <p className="text-sm font-medium text-[var(--text-app)]/40">No confirmed classes today</p>
                <p className="text-xs text-[var(--text-app)]/30">Upload a timetable and confirm your entries to see them here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todayEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex gap-4 p-4 rounded-xl border-l-4 transition-all hover:-translate-y-0.5 ${getBorderColor(entry.moduleType)} bg-[var(--bg-app)]/50`}
                  >
                    <div className="shrink-0 text-right w-20">
                      <p className="text-sm font-bold text-[var(--text-app)]">{formatTime(entry.startTime)}</p>
                      <p className="text-[10px] text-[var(--text-app)]/40 uppercase tracking-wide">{formatTime(entry.endTime)}</p>
                    </div>

                    <div className="w-px bg-[var(--nav-border)] shrink-0"></div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-sm text-[var(--text-app)] break-words min-w-0">{entry.unitName}</p>
                          <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded shrink-0 self-start ${getTagStyle(entry.moduleType)}`}>
                            {entry.moduleType}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-app)]/50">
                          {[entry.location, entry.instructor].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">

          {nextSync && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-1">Study Next</p>
                <p className="text-lg font-bold text-amber-900">{nextSync.milestone.title}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Clock size={13} className="text-amber-500" />
                  <p className="text-sm text-amber-600 font-medium">Sync Sprint</p>
                </div>
              </div>
              <div className="w-10 h-10 bg-amber-200 rounded-xl flex items-center justify-center">
                <Zap size={18} className="text-amber-600" />
              </div>
            </div>
          )}



          <div className="bg-[var(--card-bg)] p-8 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)]">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
              <h2 className="text-xl font-bold flex items-center gap-3 text-[var(--text-app)]">
                <FileText size={24} className="text-tertiary" />
                Preview Analysis
              </h2>
              <div className="flex items-center gap-2">
                {modules.length > 0 && (
                  <button
                    type="button"
                    disabled={lightboxLoading}
                    onClick={async () => {
                      setLightboxLoading(true);
                      setLightboxError(null);
                      try {
                        const entries = await apiClient.get<Array<{ timetableId?: string }>>("/api/timetable/entries");
                        const tId = entries?.[0]?.timetableId;
                        if (!tId) {
                          setLightboxError("No original timetable image is linked to this schedule.");
                          return;
                        }
                        const { signedUrl } = await getTimetableImageUrl(tId);
                        setLightboxUrl(signedUrl);
                        setLightboxOpen(true);
                      } catch (err) {
                        console.error("Failed to load original timetable image:", err);
                        setLightboxError(
                          err instanceof Error
                            ? `Failed to load timetable image: ${err.message}`
                            : "Failed to load original timetable image."
                        );
                      } finally {
                        setLightboxLoading(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-app)] bg-[var(--text-app)]/5 hover:bg-[var(--text-app)]/10 px-3.5 py-2 rounded-xl transition-all cursor-pointer min-h-[44px] disabled:opacity-50"
                  >
                    <span>{lightboxLoading ? "Loading..." : "View Original Timetable"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 px-3.5 py-2 rounded-xl transition-all cursor-pointer min-h-[44px]"
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>Add Class</span>
                </button>
              </div>
            </div>

            {lightboxError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {lightboxError}
              </div>
            )}

            {modules.length === 0 ? (
              <p className="text-sm text-[var(--text-app)]/40 mb-8">
                Upload a timetable to see extracted classes here.
              </p>
            ) : (
              <div className="space-y-5 mb-8">
                <BulkConfirmBanner modules={modules} />

                <ul className="space-y-4">
                  {sortReviewModules(modules).map((item) => (
                    <TimetableReviewCard key={item.id} module={item} />
                  ))}
                </ul>
              </div>
            )}
          </div>

          <AddUnitModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
          />

          {lightboxOpen && lightboxUrl && (
            <div
              role="dialog"
              aria-modal="true"
              tabIndex={-1}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) setLightboxOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setLightboxOpen(false);
              }}
            >
              <div
                className="relative max-w-5xl max-h-[90vh] w-full flex items-center justify-center"
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close image viewer"
                  className="absolute -top-10 right-0 rounded-full bg-white/10 hover:bg-white/20 p-2 text-white cursor-pointer"
                >
                  ✕
                </button>
                <img
                  src={lightboxUrl}
                  alt="Original uploaded timetable"
                  className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
                />
              </div>
            </div>
          )}


        </div>
      </div>

      <div className="bg-tertiary/10 p-6 rounded-2xl border border-tertiary/20 flex items-start gap-4">
        <div className="w-10 h-10 bg-tertiary/20 rounded-xl flex items-center justify-center shrink-0">
          <HelpCircle size={20} className="text-tertiary" />
        </div>
        <div>
          <h3 className="font-bold text-tertiary">Need a Hand?</h3>
          <p className="text-sm opacity-70 mt-1">
            Our OCR engine reads your timetable automatically. If any class looks off, confirm and correct it above.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Timetable;