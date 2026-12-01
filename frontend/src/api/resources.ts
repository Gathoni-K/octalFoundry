import { apiClient } from "../lib/apiClient";

export interface ResourceDocument {
    id: string;
    userId: string;
    title: string;
    sourceFilePath: string;
    status: "processing" | "ready" | "failed";
    errorCode?: string | null;
    errorMessage?: string | null;
    createdAt: string;
}

export async function getResources(): Promise<ResourceDocument[]> {
    return apiClient.get<ResourceDocument[]>("/api/resources");
}

export async function uploadResource(title: string, sourceFilePath: string): Promise<ResourceDocument> {
    return apiClient.post<ResourceDocument>("/api/resources", {
        title,
        sourceFilePath
    });
}

export async function getResourceSignedUrl(id: string): Promise<{ signedUrl: string; expiresIn: number }> {
    return apiClient.get<{ signedUrl: string; expiresIn: number }>(`/api/resources/${id}/url`);
}
