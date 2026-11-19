import { apiClient } from "../lib/apiClient";

export interface CurrentUnit {
    id: string;
    name: string;
    code: string | null;
    color: string | null;
    academicTerm: string | null;
}

export interface CurrentUnitsResponse {
    timetableId: string | null;
    academicTerm: string | null;
    units: CurrentUnit[];
}

export interface IndustryApplication {
    title: string;
    category: string;
    pitch: string;
    connectedUnits: string[];
    industryRoles: string[];
}

export interface IndustryRecommendationsResponse {
    applications: IndustryApplication[];
}

export async function getCurrentUnits(): Promise<CurrentUnitsResponse> {
    return apiClient.get<CurrentUnitsResponse>("/api/curriculum/current-units");
}

export async function getIndustryRecommendations(units?: string[], forceRefresh = false): Promise<IndustryRecommendationsResponse> {
    return apiClient.post<IndustryRecommendationsResponse>("/api/curriculum/industry-recommendations", {
        units: units && units.length > 0 ? units : undefined,
        forceRefresh: forceRefresh || undefined,
    });
}

