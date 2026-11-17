import { apiClient } from "../lib/apiClient";
import type { Module, ModuleType, DayOfWeek } from "../store/StoreGlobleState";

export interface CreateTimetablePayload {
    sourceImagePath: string;
}

export interface ConfirmTimetableEntryPayload {
    dayOfWeek?: DayOfWeek;
    startTime?: string;
    endTime?: string;
    unitName?: string;
    location?: string | null;
}

export interface EditAndConfirmSessionPayload {
    dayOfWeek?: DayOfWeek;
    startTime?: string;
    endTime?: string;
    unitName?: string;
    location?: string | null;
    instructor?: string | null;
    category?: ModuleType;
}

export interface CreateManualSessionPayload {
    unitName: string;
    unitCode?: string;
    dayOfWeek: DayOfWeek;
    startTime: string; // "HH:mm"
    endTime: string;   // "HH:mm"
    venue?: string | null;
    instructor?: string | null;
    category?: ModuleType;
}

export interface TimetableImageUrlResponse {
    signedUrl: string;
    expiresIn: number;
}

export interface TodayEntry {
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    unitName: string;
    location: string | null;
    instructor: string | null;
    moduleType: ModuleType;
    isMoved?: boolean;
    isCancelled?: boolean;
    isVenueChanged?: boolean;
    isExtra?: boolean;
    userEdited?: boolean;
}

export interface TodaysTimetableResponse {
    day: string;
    date?: string;
    entries: TodayEntry[];
}

export interface CreateTimetableResponse {
    id: string;
    sourceImagePath: string;
    entries: Module[];
}

export async function createTimetable(
    payload: CreateTimetablePayload
): Promise<CreateTimetableResponse> {
    return apiClient.post<CreateTimetableResponse>("/api/timetable/timetables", payload);
}

/**
 * Legacy confirm route — preserved for any existing callers.
 */
export async function confirmTimetableEntry(
    entryId: string,
    payload: ConfirmTimetableEntryPayload
): Promise<void> {
    return apiClient.patch(`/api/timetable/timetable-entries/${entryId}/confirm`, payload);
}

/**
 * New canonical session confirm route: supports corrections and updates review_status.
 * Accepts session id (or legacy entry id).
 */
export async function confirmSession(
    sessionId: string,
    payload: EditAndConfirmSessionPayload = {}
): Promise<void> {
    return apiClient.patch(`/api/timetable/sessions/${sessionId}/confirm`, payload);
}

/**
 * Adds a manual session via POST /api/timetable/sessions.
 */
export async function createManualSession(
    payload: CreateManualSessionPayload
): Promise<Module> {
    const raw = await apiClient.post<{
        id: string;
        unitId: string;
        unitName: string;
        dayOfWeek: DayOfWeek;
        startTime: string;
        endTime: string;
        venue: string | null;
        instructor?: string | null;
        category: ModuleType;
        source: string;
        reviewStatus: "confirmed" | "needs_review" | "edited";
    }>("/api/timetable/sessions", payload);

    return {
        id: raw.id,
        unitName: raw.unitName,
        dayOfWeek: raw.dayOfWeek,
        startTime: raw.startTime,
        endTime: raw.endTime,
        location: raw.venue ?? null,
        instructor: raw.instructor ?? null,
        moduleType: raw.category,
        certainty: "high",
        confirmed: true,
        reviewStatus: raw.reviewStatus,
        userEdited: false,
    };
}

/**
 * Soft deletes a session via DELETE /api/timetable/sessions/:id.
 */
export async function deleteSession(
    sessionId: string
): Promise<void> {
    return apiClient.delete(`/api/timetable/sessions/${sessionId}`);
}

export async function getTimetableImageUrl(
    id: string
): Promise<TimetableImageUrlResponse> {
    return apiClient.get<TimetableImageUrlResponse>(`/api/timetable/timetables/${id}/image-url`);
}

export async function getTodaysTimetable(): Promise<TodaysTimetableResponse> {
    return apiClient.get<TodaysTimetableResponse>("/api/timetable/today");
}

export async function getMyTimetableEntries(): Promise<Module[]> {
    return apiClient.get<Module[]>("/api/timetable/entries");
}
