import { apiClient } from "../lib/apiClient";

export interface CreateTimetablePayload {
    sourceImagePath: string;
}

export interface ConfirmTimetableEntryPayload {
    dayOfWeek?: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
    startTime?: string;
    endTime?: string;
    unitName?: string;
    location?: string | null;
}

export interface TimetableImageUrlResponse {
    signedUrl: string;
    expiresIn: number;
}

export async function createTimetable(
    payload: CreateTimetablePayload
): Promise<unknown> {
    return apiClient.post("/api/timetable/timetables", payload);
}

export async function confirmTimetableEntry(
    entryId: string,
    payload: ConfirmTimetableEntryPayload
): Promise<void> {
    return apiClient.patch(`/api/timetable/timetable-entries/${entryId}/confirm`, payload);
}

export async function getTimetableImageUrl(
    id: string
): Promise<TimetableImageUrlResponse> {
    return apiClient.get<TimetableImageUrlResponse>(`/api/timetable/timetables/${id}/image-url`);
}
