import { apiClient } from "../lib/apiClient";

export type GridCell = 0 | 1;

export interface AnalyticsSummary {
    streakDays: number;
    grid: GridCell[][];
    mastery: {
        totalMilestones: number;
        completed: number;
        inProgress: number;
        notStarted: number;
        completionPercent: number;
    };
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
    return apiClient.get<AnalyticsSummary>("/api/analytics/summary");
}
