import { apiClient } from "../lib/apiClient";

interface FrontierMilestone {
    id: string;
    title: string;
    order: number;
}

export interface SyncContentItem {
    roadmapId: string;
    roadmapTopic: string | null;
    window: "midweek" | "weekend";
    listSource: "new" | "struggling";
    milestone: FrontierMilestone;
}

export async function getTodaysSyncContent(): Promise<SyncContentItem[]> {
    return apiClient.get<SyncContentItem[]>("/api/sync-content/today");
}
