import { apiClient } from "../lib/apiClient";
import type { Module } from "../store/StoreGlobleState";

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

export interface TodayEntry {
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    unitName: string;
    location: string | null;
    instructor: string | null;
    moduleType: "lecture" | "lab" | "seminar" | "other";
}

export interface TodaysTimetableResponse {
    day: string;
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

export async function getTodaysTimetable(): Promise<TodaysTimetableResponse> {
    return apiClient.get<TodaysTimetableResponse>("/api/timetable/today");
}

export async function getMyTimetableEntries(): Promise<Module[]> {
    return apiClient.get<Module[]>("/api/timetable/entries");
}
