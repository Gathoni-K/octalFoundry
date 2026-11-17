import type { Module, DayOfWeek, ModuleType } from "../store/StoreGlobleState";
import type { EditAndConfirmSessionPayload } from "../api/timetable";

const CERTAINTY_RANK: Record<string, number> = {
    low: 0,
    medium: 1,
    high: 2,
};

const DAY_RANK: Record<DayOfWeek, number> = {
    monday: 0,
    tuesday: 1,
    wednesday: 2,
    thursday: 3,
    friday: 4,
    saturday: 5,
    sunday: 6,
};

export const DAYS_OF_WEEK: DayOfWeek[] = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
];

export const MODULE_CATEGORIES: ModuleType[] = [
    "lecture",
    "tutorial",
    "lab",
    "seminar",
    "other",
];

/**
 * Sorts review cards:
 * 1. Unconfirmed first, confirmed last.
 * 2. Unconfirmed sorted by certainty: low first, then medium, then high.
 * 3. Stable secondary sort: day of week (Monday–Sunday), then start time.
 */
export function sortReviewModules(modules: Module[]): Module[] {
    return [...modules].sort((a, b) => {
        // 1. Unconfirmed before confirmed
        if (a.confirmed !== b.confirmed) {
            return (a.confirmed ? 1 : 0) - (b.confirmed ? 1 : 0);
        }

        // 2. If both unconfirmed, low certainty first
        if (!a.confirmed && a.certainty !== b.certainty) {
            const rankA = CERTAINTY_RANK[a.certainty] ?? 1;
            const rankB = CERTAINTY_RANK[b.certainty] ?? 1;
            if (rankA !== rankB) return rankA - rankB;
        }

        // 3. Day of week
        const dayA = DAY_RANK[a.dayOfWeek] ?? 0;
        const dayB = DAY_RANK[b.dayOfWeek] ?? 0;
        if (dayA !== dayB) return dayA - dayB;

        // 4. Start time
        const timeDiff = a.startTime.localeCompare(b.startTime);
        if (timeDiff !== 0) return timeDiff;

        // 5. End time
        const endDiff = a.endTime.localeCompare(b.endTime);
        if (endDiff !== 0) return endDiff;

        // 6. Unit name fallback
        return a.unitName.localeCompare(b.unitName);
    });
}

/**
 * Capitalizes a day name: "monday" -> "Monday".
 */
export function capitalizeDay(day: string): string {
    if (!day) return "";
    return day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();
}

/**
 * Displays human-friendly category label: "lecture" -> "Lecture".
 */
export function formatCategoryLabel(category?: string | null): string {
    switch (category?.toLowerCase()) {
        case "lecture":  return "Lecture";
        case "tutorial": return "Tutorial";
        case "lab":      return "Lab";
        case "seminar":  return "Seminar";
        default:         return "Other";
    }
}

/**
 * Formats time range: "11:00 - 12:00".
 */
export function formatTimeRange(start: string, end: string): string {
    const s = start?.slice(0, 5) ?? "";
    const e = end?.slice(0, 5) ?? "";
    return `${s} - ${e}`;
}

/**
 * Validates session start and end times. Returns an error message or null if valid.
 */
export function validateSessionTimes(startTime: string, endTime: string): string | null {
    if (!startTime) return "Start time is required";
    if (!endTime) return "End time is required";
    if (endTime <= startTime) {
        return "End time must be after start time";
    }
    return null;
}

/**
 * Returns any module on the same day that overlaps with the given time window,
 * ignoring the current module being edited.
 */
export function findOverlappingModules(
    modules: Module[],
    currentId: string | null,
    dayOfWeek: DayOfWeek,
    startTime: string,
    endTime: string
): Module | null {
    if (!startTime || !endTime || endTime <= startTime) return null;

    for (const m of modules) {
        if (currentId && m.id === currentId) continue;
        if (m.dayOfWeek !== dayOfWeek) continue;

        // Overlap condition: startA < endB && endA > startB
        if (startTime < m.endTime && endTime > m.startTime) {
            return m;
        }
    }
    return null;
}

export interface DraftSessionValues {
    unitName: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    location?: string | null;
    instructor?: string | null;
    category?: ModuleType;
}

/**
 * Diffs draft form values against the original module, returning ONLY the changed fields.
 */
export function getChangedFields(
    original: Module,
    draft: DraftSessionValues
): EditAndConfirmSessionPayload {
    const changes: EditAndConfirmSessionPayload = {};

    const cleanDraftName = draft.unitName.trim();
    if (cleanDraftName && cleanDraftName !== original.unitName) {
        changes.unitName = cleanDraftName;
    }

    if (draft.dayOfWeek !== original.dayOfWeek) {
        changes.dayOfWeek = draft.dayOfWeek;
    }

    const cleanStart = draft.startTime.slice(0, 5);
    if (cleanStart && cleanStart !== original.startTime.slice(0, 5)) {
        changes.startTime = cleanStart;
    }

    const cleanEnd = draft.endTime.slice(0, 5);
    if (cleanEnd && cleanEnd !== original.endTime.slice(0, 5)) {
        changes.endTime = cleanEnd;
    }

    const cleanLocation = draft.location?.trim() || null;
    const cleanOrigLocation = original.location?.trim() || null;
    if (cleanLocation !== cleanOrigLocation) {
        changes.location = cleanLocation;
    }

    const cleanInstructor = draft.instructor?.trim() || null;
    const cleanOrigInstructor = original.instructor?.trim() || null;
    if (cleanInstructor !== cleanOrigInstructor) {
        changes.instructor = cleanInstructor;
    }

    if (draft.category && draft.category !== original.moduleType) {
        changes.category = draft.category;
    }

    return changes;
}

