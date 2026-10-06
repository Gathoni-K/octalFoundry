import { apiClient } from "../lib/apiClient";

export type CalendarMode = "school" | "holiday";

export interface CalendarModeResponse {
    mode: CalendarMode;
    suggestedMode: CalendarMode;
}

export async function fetchCalendarMode(): Promise<CalendarMode> {
    const data = await apiClient.get<{ mode: CalendarMode }>("/api/calendar/mode");
    return data.mode;
}

export async function fetchMyCalendarMode(): Promise<CalendarModeResponse> {
    return apiClient.get<CalendarModeResponse>("/api/users/me/calendar-mode");
}

export async function updateMyCalendarMode(mode: CalendarMode): Promise<CalendarModeResponse> {
    return apiClient.patch<CalendarModeResponse>("/api/users/me/calendar-mode", { mode });
}
