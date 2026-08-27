import { apiClient } from "../lib/apiClient";

export interface DiagnosisResult {
    message: string;
    confidence: "high" | "medium" | "low";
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
