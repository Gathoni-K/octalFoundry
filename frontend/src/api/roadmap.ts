import { apiClient } from "../lib/apiClient";

export interface Roadmap {
    id: string;
    userId: string;
    status: "generating" | "active" | "archived" | "failed";
    topic: string | null;
    stepCount: number | null;
    createdAt: string;
    updatedAt: string;
}

export interface Milestone {
    id: string;
    roadmapId: string;
    progress: "notStarted" | "inProgress" | "completed";
    title: string;
    description: string;
    order: number;
    createdAt: string;
    updatedAt: string;
}

export interface PaceCheckpoint {
    checkpointMilestoneId: string;
    checkpointMilestoneOrder: number;
    source: "student" | "algorithm";
    setAt: string;
}

export async function getActiveRoadmap(): Promise<Roadmap | null> {
    return apiClient.get<Roadmap | null>("/api/roadmap/roadmaps/active");
}

export async function getMilestones(roadmapId: string): Promise<Milestone[]> {
    return apiClient.get<Milestone[]>(`/api/roadmap/roadmaps/${roadmapId}/milestones`);
}

export async function getPaceCheckpoint(roadmapId: string): Promise<PaceCheckpoint | null> {
    const data = await apiClient.get<{ checkpoint: PaceCheckpoint | null }>(
        `/api/pace-checkpoint/roadmaps/${roadmapId}/pace-checkpoint`
    );
    return data.checkpoint;
}

export async function setPaceCheckpoint(roadmapId: string, checkpointMilestoneId: string): Promise<void> {
    await apiClient.post("/api/pace-checkpoint/pace-checkpoints", { roadmapId, checkpointMilestoneId });
}

export async function createRoadmap(topic: string): Promise<{ roadmapId: string }> {
    return apiClient.post<{ roadmapId: string }>("/api/roadmap/roadmaps", { topic });
}

export async function retryRoadmap(roadmapId: string): Promise<{ roadmapId: string }> {
    return apiClient.post<{ roadmapId: string }>(`/api/roadmap/roadmaps/${roadmapId}/retry`);
}
