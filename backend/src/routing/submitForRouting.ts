import { db } from "../db/client.js";
import { submissions } from "../db/schema/index.js";
import { problemAttempts } from "../db/schema/index.js";
import { classifySubmission, ClassifyInput } from "./classifySubmission.js";
import { AppError } from "../middlewares/errorHandler.js";
import { eq, and, count, sql } from "drizzle-orm";
import type { SupportedLanguage } from "./executeCode.js";

interface SubmitCodeInput {
    userId: string;
    milestoneId?: string;
    problemStatement: string;
    submissionType: "code";
    content: string;
    expectedAnswer: string;
    language: SupportedLanguage;
}

interface SubmitMathInput {
    userId: string;
    milestoneId?: string;
    problemStatement: string;
    submissionType: "math";
    content: string;
    expectedAnswer: string;
}

export type SubmitInput = SubmitCodeInput | SubmitMathInput;

export interface SubmitResult {
    submissionId: string;
    problemAttemptId: string;
    attemptNumber: number;
    route: string;
}

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function findOrCreateAttempt(
    tx: DbTransaction,
    userId: string,
    milestoneId: string | undefined,
    problemStatement: string,
    expectedAnswer: string
): Promise<string> {
    const existing = await tx
        .select({ id: problemAttempts.id })
        .from(problemAttempts)
        .where(
        and(
            eq(problemAttempts.userId, userId),
            eq(problemAttempts.problemStatement, problemStatement),
            milestoneId ? eq(problemAttempts.milestoneId, milestoneId) : sql`${problemAttempts.milestoneId} IS NULL`,
            eq(problemAttempts.status, "in_progress")
        )
        )
        .for("update") // lock this row for the rest of the transaction
        .limit(1);

    if (existing.length > 0) {
        return existing[0].id;
    }

    const [newAttempt] = await tx.insert(problemAttempts)
        .values({
        userId,
        milestoneId: milestoneId ?? null,
        problemStatement,
        expectedAnswer,
        status: "in_progress",
        })
        .returning();

    return newAttempt.id;
}

export async function submitForRouting(input: SubmitInput): Promise<SubmitResult> {
    const classifyInput: ClassifyInput =
        input.submissionType === "code"
        ? { submissionType: "code", content: input.content, expectedAnswer: input.expectedAnswer, language: input.language }
        : { submissionType: "math", content: input.content, expectedAnswer: input.expectedAnswer };

    const route = await classifySubmission(classifyInput);

    try {
        return await db.transaction(async (tx) => {
        const attemptId = await findOrCreateAttempt(
            tx,
            input.userId,
            input.milestoneId,
            input.problemStatement,
            input.expectedAnswer
        );

        const [{ value: existingCount }] = await tx
            .select({ value: count() })
            .from(submissions)
            .where(eq(submissions.problemAttemptId, attemptId));

        const attemptNumber = existingCount + 1;

        const [row] = await tx.insert(submissions)
            .values({
            problemAttemptId: attemptId,
            attemptNumber,
            content: input.content,
            submissionType: input.submissionType,
            language: input.submissionType === "code" ? input.language : null,
            route,
            })
            .returning();

        if (route === "correct") {
            await tx.update(problemAttempts)
            .set({ status: "resolved", updatedAt: new Date() })
            .where(eq(problemAttempts.id, attemptId));
        }

        return { submissionId: row.id, problemAttemptId: attemptId, attemptNumber, route: row.route };
        });
    } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError("Failed to store submission", 500, "SUBMISSION_STORAGE_ERROR");
    }
    }

    export async function abandonProblemAttempt(userId: string, problemAttemptId: string): Promise<void> {
    const [row] = await db
        .select({ userId: problemAttempts.userId, status: problemAttempts.status })
        .from(problemAttempts)
        .where(eq(problemAttempts.id, problemAttemptId));

    if (!row) {
        throw new AppError("Problem attempt not found", 404, "NOT_FOUND");
    }
    if (row.userId !== userId) {
        throw new AppError("You do not have access to this problem attempt", 403, "FORBIDDEN");
    }
    if (row.status !== "in_progress") {
        throw new AppError("Only in-progress attempts can be abandoned", 400, "INVALID_STATE");
    }

    await db.update(problemAttempts)
    .set({ status: "abandoned", updatedAt: new Date() })
    .where(eq(problemAttempts.id, problemAttemptId));
}