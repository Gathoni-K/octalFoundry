import { db } from "../../../db/client.js";
import { mathSubmissionSteps, submissions, problemAttempts } from "../../../db/schema/index.js";
import { AppError } from "../../../middlewares/errorHandler.js";
import { eq } from "drizzle-orm";

export interface ConfirmMathStepInput {
    content?: string;
    confidence?: "low" | "medium" | "high";
}

export async function confirmMathSubmissionStep(
    userId: string,
    stepId: string,
    corrections?: ConfirmMathStepInput
): Promise<void> {
    const [step] = await db
        .select({ submissionId: mathSubmissionSteps.submissionId })
        .from(mathSubmissionSteps)
        .where(eq(mathSubmissionSteps.id, stepId));

    if (!step) {
        throw new AppError("Math submission step not found", 404, "NOT_FOUND");
    }

    const [ownership] = await db
        .select({ userId: problemAttempts.userId })
        .from(submissions)
        .innerJoin(problemAttempts, eq(problemAttempts.id, submissions.problemAttemptId))
        .where(eq(submissions.id, step.submissionId));

    if (!ownership || ownership.userId !== userId) {
        throw new AppError("You do not have access to this math submission step", 403, "FORBIDDEN");
    }

    await db.update(mathSubmissionSteps)
        .set({ ...corrections, confirmed: true })
        .where(eq(mathSubmissionSteps.id, stepId));
}
