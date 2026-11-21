import { apiClient } from "../lib/apiClient";

export interface Roadmap {
    id: string;
    userId: string;
    type?: "academic" | "industry";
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
    category?: string | null;
    tools?: string[] | null;
    projectIdea?: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface PaceCheckpoint {
    checkpointMilestoneId: string;
    checkpointMilestoneOrder: number;
    source: "student" | "algorithm";
    setAt: string;
}

export interface RoadmapWithMilestones extends Roadmap {
    milestones?: Milestone[];
}

export async function getActiveRoadmap(
    type?: "academic" | "industry",
    includeMilestones?: boolean
): Promise<RoadmapWithMilestones | null> {
    const params = new URLSearchParams();
    if (type) params.append("type", type);
    if (includeMilestones) params.append("includeMilestones", "true");
    const query = params.toString() ? `?${params.toString()}` : "";
    return apiClient.get<RoadmapWithMilestones | null>(`/api/roadmap/roadmaps/active${query}`);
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

export async function createRoadmap(topic: string, type: "academic" | "industry" = "academic"): Promise<{ roadmapId: string }> {
    return apiClient.post<{ roadmapId: string }>("/api/roadmap/roadmaps", { topic, type });
}

export async function retryRoadmap(roadmapId: string): Promise<{ roadmapId: string }> {
    return apiClient.post<{ roadmapId: string }>(`/api/roadmap/roadmaps/${roadmapId}/retry`);
}

export async function getAllActiveRoadmaps(type?: "academic" | "industry"): Promise<Roadmap[]> {
    const url = type ? `/api/roadmap/roadmaps/active?all=true&type=${type}` : "/api/roadmap/roadmaps/active?all=true";
    return apiClient.get<Roadmap[]>(url);
}
