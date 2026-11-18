import { apiClient } from "../lib/apiClient";

export interface Probe {
    id: string;
    userId: string;
    milestoneId: string;
    question: string;
    response: string | null;
    assessment: "solid" | "partial" | "weak" | null;
    remark: string | null;
    createdAt: string;
    answeredAt: string | null;
    milestoneTitle?: string;
    misconception?: string | null;
}

export async function getTodaysProbes(): Promise<Probe[]> {
    return apiClient.post<Probe[]>("/api/sync-probe/probes/today", {});
}

export async function submitProbeResponse(probeId: string, response: string): Promise<Probe> {
    return apiClient.post<Probe>(`/api/sync-probe/probes/${probeId}/response`, { response });
}

export interface ConceptMastery {
    id: string;
    name: string;
    mastery: number;
}

export async function getConceptMastery(): Promise<ConceptMastery[]> {
    return apiClient.get<ConceptMastery[]>("/api/sync-probe/probes/mastery");
}
