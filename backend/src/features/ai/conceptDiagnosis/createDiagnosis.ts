import { db } from "../../../db/client.js";
import { diagnoses, studentMisconceptions } from "../../../db/schema/index.js";
import { submissions } from "../../../db/schema/index.js";
import { problemAttempts } from "../../../db/schema/index.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { generateDiagnosis, PriorSubmission, PriorDiagnosis } from "./generateDiagnosis.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq, desc, sql } from "drizzle-orm";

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
        .select({
            userId: problemAttempts.userId,
            problemStatement: problemAttempts.problemStatement,
            milestoneId: problemAttempts.milestoneId,
        })
        .from(problemAttempts)
        .where(eq(problemAttempts.id, problemAttemptId));

    if (!attempt) {
        throw new AppError("Problem attempt not found", 404, "NOT_FOUND");
    }

    let milestoneContext: { title: string; description: string } | undefined;
    if (attempt.milestoneId) {
        const [m] = await db
            .select({
                title: milestones.title,
                description: milestones.description,
            })
            .from(milestones)
            .where(eq(milestones.id, attempt.milestoneId));
        if (m) {
            milestoneContext = m;
        }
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

    const generated = milestoneContext
        ? await generateDiagnosis(attempt.problemStatement, submissionHistory, priorDiagnoses, milestoneContext, attempt.userId ?? undefined)
        : await generateDiagnosis(attempt.problemStatement, submissionHistory, priorDiagnoses, undefined, attempt.userId ?? undefined);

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

        if (attempt.userId && attempt.milestoneId && generated.misconception) {
            await db.insert(studentMisconceptions)
                .values({
                    userId: attempt.userId,
                    milestoneId: attempt.milestoneId,
                    misconception: generated.misconception,
                    frequency: 1,
                    lastObservedAt: sql`now()`,
                    status: "active",
                })
                .onConflictDoUpdate({
                    target: [
                        studentMisconceptions.userId,
                        studentMisconceptions.milestoneId,
                        studentMisconceptions.misconception,
                    ],
                    set: {
                        frequency: sql`${studentMisconceptions.frequency} + 1`,
                        lastObservedAt: sql`now()`,
                        status: "active",
                        updatedAt: sql`now()`,
                    },
                });
        }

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