import { apiClient } from "../lib/apiClient";

export interface DiagnosisResult {
    message: string;
    confidence: "high" | "medium" | "low";
}

export interface StudentWeaknessItem {
    id: string;
    milestoneId: string;
    milestoneTitle: string;
    misconception: string;
    frequency: number;
    lastObservedAt: string;
}

export async function createDiagnosis(
    submissionId: string,
    problemAttemptId: string
): Promise<DiagnosisResult> {
    return apiClient.post<DiagnosisResult>("/api/diagnosis/diagnoses", {
        submissionId,
        problemAttemptId,
    });
}

export async function getStudentWeaknesses(): Promise<{ weaknesses: StudentWeaknessItem[] }> {
    return apiClient.get<{ weaknesses: StudentWeaknessItem[] }>("/api/users/me/weaknesses");
}

