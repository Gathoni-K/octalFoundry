import React, { useState, useEffect } from "react";
import { X, Plus, Loader2, Info, RotateCcw } from "lucide-react";
import type { DayOfWeek, ModuleType } from "../../store/StoreGlobleState";
import { useModuleStore } from "../../store/StoreGlobleState";
import { createManualSession } from "../../api/timetable";
import {
    DAYS_OF_WEEK,
    MODULE_CATEGORIES,
    capitalizeDay,
    formatCategoryLabel,
    formatTimeRange,
    validateSessionTimes,
    findOverlappingModules,
} from "../../lib/timetableHelpers";

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export const AddUnitModal: React.FC<Props> = ({ isOpen, onClose }) => {
    const modules = useModuleStore((state) => state.modules);
    const addModule = useModuleStore((state) => state.addModule);

    const [unitName, setUnitName] = useState("");
    const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>("monday");
    const [startTime, setStartTime] = useState("09:00");
    const [endTime, setEndTime] = useState("11:00");
    const [venue, setVenue] = useState("");
    const [instructor, setInstructor] = useState("");
    const [category, setCategory] = useState<ModuleType>("lecture");

    const [unitNameError, setUnitNameError] = useState<string | null>(null);
    const [timeError, setTimeError] = useState<string | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setUnitName("");
            setDayOfWeek("monday");
            setStartTime("09:00");
            setEndTime("11:00");
            setVenue("");
            setInstructor("");
            setCategory("lecture");
            setUnitNameError(null);
            setTimeError(null);
            setSubmitError(null);
            setIsSubmitting(false);
        }
    }, [isOpen]);

    // Close on Escape key
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const overlappingSession = findOverlappingModules(
        modules,
        null,
        dayOfWeek,
        startTime,
        endTime
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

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

        if (!valid) return;

        setIsSubmitting(true);
        setSubmitError(null);

        try {
            const newModule = await createManualSession({
                unitName: unitName.trim(),
                dayOfWeek,
                startTime,
                endTime,
                venue: venue.trim() || null,
                instructor: instructor.trim() || null,
                category,
            });

            addModule(newModule);
            onClose();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Could not add class. Please try again.";
            setSubmitError(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-unit-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        >
            <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] w-full max-w-lg rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between pb-4 border-b border-[var(--nav-border)] mb-5">
                    <h2
                        id="add-unit-modal-title"
                        className="text-lg font-bold text-[var(--text-app)] flex items-center gap-2"
                    >
                        <Plus size={20} className="text-primary" aria-hidden="true" />
                        Add Class Manually
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close add class modal"
                        className="text-[var(--text-app)]/50 hover:text-[var(--text-app)] p-1.5 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Unit Name */}
                    <div className="space-y-1">
                        <label htmlFor="new-unit-name" className="text-xs font-semibold text-[var(--text-app)]/70">
                            Unit / Course Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="new-unit-name"
                            type="text"
                            value={unitName}
                            onChange={(e) => {
                                setUnitName(e.target.value);
                                if (unitNameError) setUnitNameError(null);
                            }}
                            placeholder="e.g. Computer Networks"
                            className={`w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border ${
                                unitNameError ? "border-red-500" : "border-[var(--nav-border)]"
                            } text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]`}
                        />
                        {unitNameError && (
                            <p className="text-xs text-red-500 font-medium">{unitNameError}</p>
                        )}
                    </div>

                    {/* Day & Category */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor="new-day" className="text-xs font-semibold text-[var(--text-app)]/70">
                                Day of Week
                            </label>
                            <select
                                id="new-day"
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
                            <label htmlFor="new-category" className="text-xs font-semibold text-[var(--text-app)]/70">
                                Category
                            </label>
                            <select
                                id="new-category"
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

                    {/* Times */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor="new-start-time" className="text-xs font-semibold text-[var(--text-app)]/70">
                                Start Time <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="new-start-time"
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
                            <label htmlFor="new-end-time" className="text-xs font-semibold text-[var(--text-app)]/70">
                                End Time <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="new-end-time"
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
                                Notice: Overlaps with <strong>{overlappingSession.unitName}</strong> ({formatTimeRange(overlappingSession.startTime, overlappingSession.endTime)}).
                            </span>
                        </div>
                    )}

                    {/* Venue & Instructor */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label htmlFor="new-venue" className="text-xs font-semibold text-[var(--text-app)]/70">
                                Venue / Room (optional)
                            </label>
                            <input
                                id="new-venue"
                                type="text"
                                value={venue}
                                onChange={(e) => setVenue(e.target.value)}
                                placeholder="e.g. Lab 4"
                                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border border-[var(--nav-border)] text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="new-instructor" className="text-xs font-semibold text-[var(--text-app)]/70">
                                Instructor (optional)
                            </label>
                            <input
                                id="new-instructor"
                                type="text"
                                value={instructor}
                                onChange={(e) => setInstructor(e.target.value)}
                                placeholder="e.g. Prof. Smith"
                                className="w-full px-3 py-2 text-sm rounded-lg bg-[var(--bg-app)] border border-[var(--nav-border)] text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px]"
                            />
                        </div>
                    </div>

                    {/* Submit Error */}
                    {submitError && (
                        <div role="alert" className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-600 dark:text-red-400 flex items-center justify-between">
                            <span>{submitError}</span>
                            <button
                                type="button"
                                onClick={(e) => handleSubmit(e)}
                                className="inline-flex items-center gap-1 font-bold underline hover:opacity-80 min-h-[44px] px-2 cursor-pointer"
                            >
                                <RotateCcw size={12} />
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Modal Actions */}
                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--nav-border)]">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2 text-xs font-semibold text-[var(--text-app)]/70 hover:text-[var(--text-app)] bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-lg transition-colors cursor-pointer min-h-[44px]"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-primary hover:brightness-110 active:scale-95 rounded-lg transition-all shadow-md shadow-primary/20 disabled:opacity-50 cursor-pointer min-h-[44px]"
                        >
                            {isSubmitting && <Loader2 size={13} className="animate-spin" />}
                            <span>Add Class</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

