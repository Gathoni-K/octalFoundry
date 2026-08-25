import { db } from "../../../db/client.js";
import { submissions, reviewComments, mathSubmissionSteps } from "../../../db/schema/index.js";
import { generateMathReview } from "./generateMathReview.js";
import { checkMathReviewTone } from "./toneGuardrail.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq, asc } from "drizzle-orm";

const ELIGIBLE_ROUTES = new Set(["correct", "needs_diagnosis"] as const);

export interface MathReviewCommentRow {
    id: string;
    submissionId: string;
    lineNumber: number | null;
    stepNumber: number | null;
    comment: string;
    createdAt: Date | null;
}

export async function createMathReview(submissionId: string): Promise<MathReviewCommentRow[]> {
    const [submission] = await db
        .select({
            id: submissions.id,
            submissionType: submissions.submissionType,
            route: submissions.route,
        })
        .from(submissions)
        .where(eq(submissions.id, submissionId));

    if (!submission) {
        throw new AppError("Submission not found", 404, "NOT_FOUND");
    }

    if (submission.submissionType !== "math") {
        throw new AppError(
            `Math review is only available for math submissions, got: ${submission.submissionType}`,
            400,
            "INVALID_SUBMISSION_TYPE"
        );
    }

    if (!ELIGIBLE_ROUTES.has(submission.route as any)) {
        throw new AppError(
            `Math review cannot be generated for submissions with route: ${submission.route}`,
            400,
            "INVALID_ROUTE_FOR_REVIEW"
        );
    }

    const steps = await db
        .select({
            stepNumber: mathSubmissionSteps.stepNumber,
            content: mathSubmissionSteps.content,
        })
        .from(mathSubmissionSteps)
        .where(eq(mathSubmissionSteps.submissionId, submissionId))
        .orderBy(asc(mathSubmissionSteps.stepNumber));

    if (steps.length === 0) {
        throw new AppError(
            "No steps found for this math submission; cannot generate a math review",
            400,
            "REVIEW_MISSING_STEPS"
        );
    }

    const generated = await generateMathReview(steps);

    const guardrail = await checkMathReviewTone(generated.comments);

    if (!guardrail.passed) {
        return [];
    }

    if (generated.comments.length === 0) {
        return [];
    }

    try {
        const insertedRows = await db
            .insert(reviewComments)
            .values(
                generated.comments.map((c) => ({
                    submissionId,
                    lineNumber: null,
                    stepNumber: c.stepNumber,
                    comment: c.comment,
                }))
            )
            .returning();

        return insertedRows as MathReviewCommentRow[];
    } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError("Failed to store math review comments", 500, "REVIEW_STORAGE_ERROR");
    }
}
