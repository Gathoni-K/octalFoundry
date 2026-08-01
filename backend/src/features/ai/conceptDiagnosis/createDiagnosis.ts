import { db } from "../../../db/client.js";
import { diagnoses } from "../../../db/schema/index.js";
import { submissions } from "../../../db/schema/index.js";
import { problemAttempts } from "../../../db/schema/index.js";
import { generateDiagnosis, PriorSubmission, PriorDiagnosis } from "./generateDiagnosis.js";
import { AppError } from "../../../middlewares/errorHandler.js";
import { eq, desc } from "drizzle-orm";

export interface CreateDiagnosisResult {
    diagnosisId: string;
    misconception: string;
    confidence: "low" | "medium" | "high";
    evidence: string;
}

export async function createDiagnosis(
    submissionId: string,
    problemAttemptId: string
): Promise<CreateDiagnosisResult> {
    const [triggeringSubmission] = await db
        .select({ id: submissions.id, route: submissions.route, problemAttemptId: submissions.problemAttemptId })
        .from(submissions)
        .where(eq(submissions.id, submissionId));

    if (!triggeringSubmission) {
        throw new AppError("Submission not found", 404, "NOT_FOUND");
    }

    if (triggeringSubmission.problemAttemptId !== problemAttemptId) {
        throw new AppError("Submission does not belong to the given problem attempt", 400, "MISMATCHED_ATTEMPT");
    }

    if (triggeringSubmission.route !== "needs_diagnosis") {
        throw new AppError(
        `Diagnosis can only be generated for submissions routed to needs_diagnosis, got: ${triggeringSubmission.route}`,
        400,
        "INVALID_ROUTE_FOR_DIAGNOSIS"
        );
    }

    const [attempt] = await db
        .select({ problemStatement: problemAttempts.problemStatement })
        .from(problemAttempts)
        .where(eq(problemAttempts.id, problemAttemptId));

    if (!attempt) {
        throw new AppError("Problem attempt not found", 404, "NOT_FOUND");
    }

    const submissionRows = await db
        .select({
        attemptNumber: submissions.attemptNumber,
        content: submissions.content,
        route: submissions.route,
        })
        .from(submissions)
        .where(eq(submissions.problemAttemptId, problemAttemptId))
        .orderBy(submissions.attemptNumber);

    const submissionHistory: PriorSubmission[] = submissionRows;

    const priorDiagnosisRows = await db
        .select({
        misconception: diagnoses.misconception,
        confidence: diagnoses.confidence,
        createdAt: diagnoses.createdAt,
        })
        .from(diagnoses)
        .where(eq(diagnoses.problemAttemptId, problemAttemptId))
        .orderBy(desc(diagnoses.createdAt));

    const priorDiagnoses: PriorDiagnosis[] = priorDiagnosisRows;

    const generated = await generateDiagnosis(attempt.problemStatement, submissionHistory, priorDiagnoses);

    try {
        const [row] = await db.insert(diagnoses)
        .values({
            problemAttemptId,
            submissionId,
            misconception: generated.misconception,
            confidence: generated.confidence,
            evidence: generated.evidence,
        })
        .returning();

        return {
        diagnosisId: row.id,
        misconception: row.misconception,
        confidence: row.confidence,
        evidence: row.evidence,
        };
    } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError("Failed to store diagnosis", 500, "DIAGNOSIS_STORAGE_ERROR");
    }
}