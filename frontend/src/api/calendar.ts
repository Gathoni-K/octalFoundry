import { apiClient } from "../lib/apiClient";

export type CalendarMode = "school" | "holiday";

export async function fetchCalendarMode(): Promise<CalendarMode> {
    const data = await apiClient.get<{ mode: CalendarMode }>("/api/calendar/mode");
    return data.mode;
}
