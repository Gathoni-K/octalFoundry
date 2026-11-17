import React, { useState, useEffect, useRef, useCallback } from "react";
import {
    CheckCircle2,
    AlertTriangle,
    Edit3,
    Trash2,
    X,
    Loader2,
    Info,
    RotateCcw,
} from "lucide-react";
import type { Module, DayOfWeek, ModuleType } from "../../store/StoreGlobleState";
import { useModuleStore } from "../../store/StoreGlobleState";
import { confirmSession, deleteSession } from "../../api/timetable";
import {
    capitalizeDay,
    formatCategoryLabel,
    formatTimeRange,
    validateSessionTimes,
    findOverlappingModules,
    getChangedFields,
    DAYS_OF_WEEK,
    MODULE_CATEGORIES,
} from "../../lib/timetableHelpers";

interface Props {
    module: Module;
}

export const TimetableReviewCard: React.FC<Props> = ({ module: item }) => {
    const modules = useModuleStore((state) => state.modules);
    const updateModule = useModuleStore((state) => state.updateModule);
    const removeModule = useModuleStore((state) => state.removeModule);

    // Edit state
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    // Delete state
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    // Form fields
    const [unitName, setUnitName] = useState(item.unitName);
    const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(item.dayOfWeek);
    const [startTime, setStartTime] = useState(item.startTime.slice(0, 5));
    const [endTime, setEndTime] = useState(item.endTime.slice(0, 5));
    const [venue, setVenue] = useState(item.location ?? "");
    const [instructor, setInstructor] = useState(item.instructor ?? "");
    const [category, setCategory] = useState<ModuleType>(item.moduleType);

    // Form errors
    const [unitNameError, setUnitNameError] = useState<string | null>(null);
    const [timeError, setTimeError] = useState<string | null>(null);

    // Announcement for screen readers
    const [ariaAnnouncement, setAriaAnnouncement] = useState("");

    const cardRef = useRef<HTMLLIElement>(null);

    // Sync state when props change
    useEffect(() => {
        setUnitName(item.unitName);
        setDayOfWeek(item.dayOfWeek);
        setStartTime(item.startTime.slice(0, 5));
        setEndTime(item.endTime.slice(0, 5));
        setVenue(item.location ?? "");
        setInstructor(item.instructor ?? "");
        setCategory(item.moduleType);
    }, [item]);

    const handleCancelEdit = useCallback(() => {
        setUnitName(item.unitName);
        setDayOfWeek(item.dayOfWeek);
        setStartTime(item.startTime.slice(0, 5));
        setEndTime(item.endTime.slice(0, 5));
        setVenue(item.location ?? "");
        setInstructor(item.instructor ?? "");
        setCategory(item.moduleType);
        setUnitNameError(null);
        setTimeError(null);
        setSaveError(null);
        setIsEditing(false);
    }, [item]);

    // Handle Escape key to cancel editing
    useEffect(() => {
        if (!isEditing) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                handleCancelEdit();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isEditing, handleCancelEdit]);

    const handleStartEdit = () => {
        setUnitName(item.unitName);
        setDayOfWeek(item.dayOfWeek);
        setStartTime(item.startTime.slice(0, 5));
        setEndTime(item.endTime.slice(0, 5));
        setVenue(item.location ?? "");
        setInstructor(item.instructor ?? "");
        setCategory(item.moduleType);
        setUnitNameError(null);
        setTimeError(null);
        setSaveError(null);
        setIsConfirmingDelete(false);
        setIsEditing(true);
    };

    const validateForm = (): boolean => {
        let valid = true;

        if (!unitName.trim()) {
            setUnitNameError("Unit name is required");
            valid = false;
        } else {
            setUnitNameError(null);
        }

        const timeErr = validateSessionTimes(startTime, endTime);
        if (timeErr) {
            setTimeError(timeErr);
            valid = false;
        } else {
            setTimeError(null);
        }

        return valid;
    };

    const handleSaveAndConfirm = async () => {
        if (!validateForm()) return;

        setIsSaving(true);
        setSaveError(null);

        const draft = {
            unitName: unitName.trim(),
            dayOfWeek,
            startTime,
            endTime,
            location: venue.trim() || null,
            instructor: instructor.trim() || null,
            category,
        };

        const changedFields = getChangedFields(item, draft);
        const hasChanges = Object.keys(changedFields).length > 0;

        try {
            await confirmSession(item.id, changedFields);

            updateModule(item.id, {
                ...changedFields,
                confirmed: true,
                userEdited: hasChanges ? true : item.userEdited,
                reviewStatus: "confirmed",
            });

            setIsEditing(false);
            setAriaAnnouncement(`${unitName} confirmed successfully.`);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to save changes. Please try again.";
            setSaveError(message);
            setAriaAnnouncement("Failed to save changes.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleQuickConfirm = async () => {
        setIsSaving(true);
        setSaveError(null);

        try {
            await confirmSession(item.id, {});
            updateModule(item.id, { confirmed: true, reviewStatus: "confirmed" });
            setAriaAnnouncement(`${item.unitName} confirmed.`);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to confirm. Please try again.";
            setSaveError(message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        setIsDeleting(true);
        setDeleteError(null);

        try {
            await deleteSession(item.id);
            removeModule(item.id);
            setAriaAnnouncement(`${item.unitName} deleted.`);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Could not delete class. Please try again.";
            setDeleteError(message);
            setIsDeleting(false);
        }
    };

    // Check for overlap warning during edit (non-blocking)
    const overlappingSession = isEditing
        ? findOverlappingModules(modules, item.id, dayOfWeek, startTime, endTime)
        : null;

    // Border highlight based on module category and review status
    const getBorderAccent = () => {
        switch (item.moduleType) {
            case "lecture":  return "border-l-primary";
            case "tutorial": return "border-l-emerald-500";
            case "lab":      return "border-l-blue-500";
            case "seminar":  return "border-l-purple-500";
            default:         return "border-l-amber-500";
        }
    };

    // Badge styling for module category
    const getCategoryBadgeClass = (cat: ModuleType) => {
        switch (cat) {
            case "lecture":
                return "bg-primary/10 text-primary border-primary/20";
            case "tutorial":
                return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300/40";
            case "lab":
                return "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300/40";
            case "seminar":
                return "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300/40";
            default:
                return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-300/40";
        }
    };

    // Show warning banner only for unconfirmed low/medium certainty
    const showUncertaintyWarning = !item.confirmed && item.certainty !== "high";

    return (
        <li
            ref={cardRef}
            className={`p-5 bg-[var(--card-bg)] rounded-xl border border-[var(--nav-border)] border-l-4 ${getBorderAccent()} shadow-sm hover:shadow-md transition-all duration-200`}
        >
            {/* Screen reader announcement */}
            <div className="sr-only" aria-live="polite">
                {ariaAnnouncement}
            </div>

            {!isEditing ? (
                /* ─── Collapsed / View Mode ─────────────────────────────────── */
                <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-bold text-base text-[var(--text-app)] break-words">
                                    {item.unitName}
                                </h3>

                                {item.confirmed && (
                                    <span
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full"
                                        title="Confirmed by student"
                                    >
                                        <CheckCircle2 size={13} aria-hidden="true" />
                                        Confirmed
                                    </span>
                                )}

                                {item.userEdited && (
                                    <span
                                        className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded"
                                        title="Customized by student"
                                    >
                                        Edited
                                    </span>
                                )}
                            </div>

                            <p className="text-sm text-[var(--text-app)]/70 mt-1">
                                <span className="font-medium text-[var(--text-app)]">
                                    {capitalizeDay(item.dayOfWeek)}
                                </span>{" "}
                                · {formatTimeRange(item.startTime, item.endTime)}
                                {item.location && <span> · {item.location}</span>}
                                {item.instructor && <span> · {item.instructor}</span>}
                            </p>
                        </div>

                        {/* Category Badge */}
                        <span
                            className={`text-[11px] font-bold tracking-wide px-2.5 py-1 rounded-md border shrink-0 ${getCategoryBadgeClass(
                                item.moduleType
                            )}`}
                        >
                            {formatCategoryLabel(item.moduleType)}
                        </span>
                    </div>

                    {/* Low/Medium Certainty Warning (WCAG AA Compliant) */}
                    {showUncertaintyWarning && (
                        <div
                            role="alert"
                            className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-medium"
                        >
                            <AlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                            <span>We're not sure about this. Please check the details.</span>
                        </div>
                    )}

                    {/* Card Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--nav-border)]/60">
                        {/* Delete Action with Confirmation */}
                        {!isConfirmingDelete ? (
                            <button
                                type="button"
                                onClick={() => setIsConfirmingDelete(true)}
                                aria-label={`Delete ${item.unitName}`}
                                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-app)]/50 hover:text-red-500 dark:hover:text-red-400 py-1.5 px-2 rounded-lg transition-colors cursor-pointer min-h-[44px]"
                            >
                                <Trash2 size={14} aria-hidden="true" />
                                <span>Delete</span>
                            </button>
                        ) : (
                            <div className="flex items-center gap-2 animate-in fade-in duration-200">
                                <span className="text-xs text-red-600 dark:text-red-400 font-medium">Delete this class?</span>
                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    disabled={isDeleting}
                                    className="text-xs font-bold text-white bg-red-600 px-2.5 py-1 rounded-md hover:bg-red-700 disabled:opacity-50 cursor-pointer min-h-[44px] flex items-center"
                                >
                                    {isDeleting ? <Loader2 size={13} className="animate-spin" /> : "Yes, Delete"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsConfirmingDelete(false)}
                                    className="text-xs text-[var(--text-app)]/60 hover:text-[var(--text-app)] py-1 px-2 rounded cursor-pointer min-h-[44px] flex items-center"
                                >
                                    Cancel
                                </button>
                            </div>
                        )}

                        {/* Edit & Confirm Actions */}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleStartEdit}
                                aria-label={`Edit ${item.unitName}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-app)]/80 hover:text-primary bg-[var(--bg-app)] hover:bg-primary/5 border border-[var(--nav-border)] px-3 py-1.5 rounded-lg transition-all cursor-pointer min-h-[44px]"
                            >
                                <Edit3 size={13} aria-hidden="true" />
                                <span>Edit</span>
                            </button>

                            {!item.confirmed && (
                                <button
                                    type="button"
                                    onClick={handleQuickConfirm}
                                    disabled={isSaving}
                                    aria-label={`Confirm ${item.unitName}`}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-primary hover:brightness-110 active:scale-95 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer shadow-sm shadow-primary/20 disabled:opacity-50 min-h-[44px]"
                                >
                                    {isSaving ? <Loader2 size={14} className="animate-spin" /> : "Confirm"}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Quick confirm / delete error */}
                    {(saveError || deleteError) && (
                        <div role="alert" className="p-2.5 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs rounded-lg flex items-center justify-between">
                            <span>{saveError || deleteError}</span>
                            <button
                                type="button"
                                onClick={() => { setSaveError(null); setDeleteError(null); }}
                                className="text-red-600 dark:text-red-400 hover:opacity-80 min-h-[44px] min-w-[44px] flex items-center justify-center"
                                aria-label="Dismiss error"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                /* ─── Expanded / Inline Edit Mode ───────────────────────────── */
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSaveAndConfirm();
                    }}
                    className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-1 duration-200"
                >
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--nav-border)]">
                        <span className="text-sm font-bold text-[var(--text-app)] flex items-center gap-1.5">
                            <Edit3 size={15} className="text-primary" aria-hidden="true" />
                            Edit Class Details
                        </span>
                        <button
                            type="button"
                            onClick={handleCancelEdit}
                            aria-label="Cancel editing"
                            className="text-[var(--text-app)]/50 hover:text-[var(--text-app)] p-1 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {/* Unit Name Input */}
                    <div className="space-y-1">
                        <label htmlFor={`unit-name-${item.id}`} className="text-xs font-semibold text-[var(--text-app)]/70">
                            Unit / Course Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id={`unit-name-${item.id}`}
                            type="text"
                            value={unitName}
                            onChange={(e) => {
                                setUnitName(e.target.value);
                                if (unitNameError) setUnitNameError(null);
                            }}
                            placeholder="e.g. Distributed Systems"
                            className={`w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border ${
                                unitNameError ? "border-red-500" : "border-[var(--nav-border)]"
                            } text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]`}
                        />
                        {unitNameError && (
                            <p className="text-xs text-red-500 font-medium">{unitNameError}</p>
                        )}
                    </div>

                    {/* Day & Category Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor={`day-${item.id}`} className="text-xs font-semibold text-[var(--text-app)]/70">
                                Day of Week
                            </label>
                            <select
                                id={`day-${item.id}`}
                                value={dayOfWeek}
                                onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
                                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border border-[var(--nav-border)] text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                            >
                                {DAYS_OF_WEEK.map((d) => (
                                    <option key={d} value={d}>
                                        {capitalizeDay(d)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label htmlFor={`category-${item.id}`} className="text-xs font-semibold text-[var(--text-app)]/70">
                                Category
                            </label>
                            <select
                                id={`category-${item.id}`}
                                value={category}
                                onChange={(e) => setCategory(e.target.value as ModuleType)}
                                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border border-[var(--nav-border)] text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                            >
                                {MODULE_CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                        {formatCategoryLabel(c)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Start Time & End Time Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor={`start-time-${item.id}`} className="text-xs font-semibold text-[var(--text-app)]/70">
                                Start Time <span className="text-red-500">*</span>
                            </label>
                            <input
                                id={`start-time-${item.id}`}
                                type="time"
                                value={startTime}
                                onChange={(e) => {
                                    setStartTime(e.target.value);
                                    if (timeError) setTimeError(null);
                                }}
                                className={`w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border ${
                                    timeError ? "border-red-500" : "border-[var(--nav-border)]"
                                } text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]`}
                            />
                        </div>

                        <div className="space-y-1">
                            <label htmlFor={`end-time-${item.id}`} className="text-xs font-semibold text-[var(--text-app)]/70">
                                End Time <span className="text-red-500">*</span>
                            </label>
                            <input
                                id={`end-time-${item.id}`}
                                type="time"
                                value={endTime}
                                onChange={(e) => {
                                    setEndTime(e.target.value);
                                    if (timeError) setTimeError(null);
                                }}
                                className={`w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border ${
                                    timeError ? "border-red-500" : "border-[var(--nav-border)]"
                                } text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]`}
                            />
                        </div>
                    </div>
                    {timeError && (
                        <p className="text-xs text-red-500 font-medium -mt-2">{timeError}</p>
                    )}

                    {/* Overlap Warning (Non-blocking) */}
                    {overlappingSession && (
                        <div
                            role="status"
                            className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-medium"
                        >
                            <Info size={15} className="shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                            <span>
                                Notice: This slot overlaps with <strong>{overlappingSession.unitName}</strong> ({formatTimeRange(overlappingSession.startTime, overlappingSession.endTime)}).
                            </span>
                        </div>
                    )}

                    {/* Venue & Instructor Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor={`venue-${item.id}`} className="text-xs font-semibold text-[var(--text-app)]/70">
                                Venue / Room (optional)
                            </label>
                            <input
                                id={`venue-${item.id}`}
                                type="text"
                                value={venue}
                                onChange={(e) => setVenue(e.target.value)}
                                placeholder="e.g. Science Lab 2"
                                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border border-[var(--nav-border)] text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label htmlFor={`instructor-${item.id}`} className="text-xs font-semibold text-[var(--text-app)]/70">
                                Instructor (optional)
                            </label>
                            <input
                                id={`instructor-${item.id}`}
                                type="text"
                                value={instructor}
                                onChange={(e) => setInstructor(e.target.value)}
                                placeholder="e.g. Dr. Jane Doe"
                                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border border-[var(--nav-border)] text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                            />
                        </div>
                    </div>

                    {/* Save Error & Retry */}
                    {saveError && (
                        <div role="alert" className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-600 dark:text-red-400 flex items-center justify-between">
                            <span>{saveError}</span>
                            <button
                                type="button"
                                onClick={handleSaveAndConfirm}
                                className="inline-flex items-center gap-1 font-bold underline hover:opacity-80 min-h-[44px] px-2 cursor-pointer"
                            >
                                <RotateCcw size={12} />
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Edit Form Actions */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--nav-border)]">
                        <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={isSaving}
                            className="px-4 py-2 text-xs font-semibold text-[var(--text-app)]/70 hover:text-[var(--text-app)] bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-lg transition-colors cursor-pointer min-h-[44px]"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-primary hover:brightness-110 active:scale-95 rounded-lg transition-all shadow-md shadow-primary/20 disabled:opacity-50 cursor-pointer min-h-[44px]"
                        >
                            {isSaving && <Loader2 size={13} className="animate-spin" />}
                            <span>Save and Confirm</span>
                        </button>
                    </div>
                </form>
            )}
        </li>
    );
};

