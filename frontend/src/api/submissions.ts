import { apiClient } from "../lib/apiClient";

export type SupportedLanguage =
    | "javascript" | "typescript" | "python"
    | "java" | "php" | "c" | "cpp" | "csharp";

export type SubmissionRoute =
    | "syntax_error" | "runtime_error" | "correct"
    | "needs_diagnosis" | "unparseable" | "processing";

export interface SubmitCodePayload {
    submissionType: "code";
    milestoneId?: string;
    problemStatement?: string;
    content: string;
    expectedAnswer?: string;
    language: SupportedLanguage;
}

export interface SubmitMathPayload {
    submissionType: "math";
    milestoneId?: string;
    problemStatement: string;
    sourceImagePath: string;
    expectedAnswer: string;
}

export interface SubmitResult {
    submissionId: string;
    problemAttemptId: string;
    attemptNumber: number;
    route: SubmissionRoute;
}

export async function submitSubmission(
    payload: SubmitCodePayload | SubmitMathPayload
): Promise<SubmitResult> {
    return apiClient.post<SubmitResult>("/api/submission/submissions", payload);
}

export async function abandonProblemAttempt(problemAttemptId: string): Promise<void> {
    return apiClient.patch(`/api/submission/problem-attempts/${problemAttemptId}/abandon`);
}

export interface ConfirmMathStepPayload {
    content?: string;
    confidence?: "low" | "medium" | "high";
}

export async function confirmMathSubmissionStep(
    stepId: string,
    payload: ConfirmMathStepPayload
): Promise<void> {
    return apiClient.patch(`/api/submission/math-submission-steps/${stepId}/confirm`, payload);
}
