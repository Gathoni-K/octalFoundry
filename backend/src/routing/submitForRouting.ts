import { db } from "../db/client.js";
import { submissions, studentMisconceptions } from "../db/schema/index.js";
import { problemAttempts } from "../db/schema/index.js";
import { classifySubmission, ClassifyInput } from "./classifySubmission.js";
import { processMathSubmission } from "../features/ai/mathOcr/processMathSubmission.js";
import { AppError } from "../middleware/errorHandler.js";
import { eq, and, count, sql } from "drizzle-orm";
import type { SupportedLanguage } from "./executeCode.js";

interface SubmitCodeInput {
    userId: string;
    milestoneId?: string;
    problemStatement?: string;
    submissionType: "code";
    content: string;
    expectedAnswer?: string;
    language: SupportedLanguage;
}

interface SubmitMathInput {
    userId: string;
    milestoneId?: string;
    problemStatement: string;
    submissionType: "math";
    sourceImagePath: string;
    expectedAnswer: string;
}

export type SubmitInput = SubmitCodeInput | SubmitMathInput;

const DEFAULT_CODE_PROBLEM = "Code submission without a problem statement";
const DEFAULT_CODE_EXPECTED_ANSWER = "";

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
    expectedAnswer: string,
    sourceImagePath?: string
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
        .for("update")
        .limit(1);

    if (existing.length > 0) {
        if (sourceImagePath) {
            await tx.update(problemAttempts)
                .set({ sourceImagePath, updatedAt: new Date() })
                .where(eq(problemAttempts.id, existing[0].id));
        }
        return existing[0].id;
    }

    const [newAttempt] = await tx.insert(problemAttempts)
        .values({
            userId,
            milestoneId: milestoneId ?? null,
            problemStatement,
            expectedAnswer,
            sourceImagePath: sourceImagePath ?? null,
            status: "in_progress",
        })
        .returning();

    return newAttempt.id;
}

function extractAnswerExpression(raw: string): string {
    if (!raw) return raw;
    let clean = raw.trim();
    clean = clean.replace(/^(?:step\s*\d+[:.]?|answer[:.]?)\s*/i, "");
    clean = clean.replace(/\/=|\$|sh\b|ksh\b/gi, "").trim();
    if (clean.includes("=")) {
        const parts = clean.split("=");
        const rhs = parts[parts.length - 1].trim();
        if (rhs.length > 0) {
            clean = rhs;
        }
    }
    if (clean.endsWith("%")) {
        const val = clean.slice(0, -1).trim();
        clean = `(${val}/100)`;
    }
    // Convert implicit multiplication like C(1+i) to C * (1+i) so mathjs does not treat it as a function call
    clean = clean.replace(/([a-zA-Z0-9])\s*\(/g, "$1 * (");
    return clean || raw;
}

export async function submitForRouting(input: SubmitInput): Promise<SubmitResult> {
    if (input.submissionType === "code") {
        const expectedAnswer = input.expectedAnswer ?? DEFAULT_CODE_EXPECTED_ANSWER;
        const problemStatement = input.problemStatement?.trim() || DEFAULT_CODE_PROBLEM;
        const classifyInput: ClassifyInput = { submissionType: "code", content: input.content, expectedAnswer, language: input.language };
        const route = await classifySubmission(classifyInput);

        try {
            return await db.transaction(async (tx) => {
                const attemptId = await findOrCreateAttempt(tx, input.userId, input.milestoneId, problemStatement, expectedAnswer);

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
                        language: input.language,
                        route,
                    })
                    .returning();

                if (route === "correct") {
                    await tx.update(problemAttempts)
                        .set({ status: "resolved", updatedAt: new Date() })
                        .where(eq(problemAttempts.id, attemptId));

                    if (input.milestoneId) {
                        await tx.update(studentMisconceptions)
                            .set({ status: "resolved", updatedAt: new Date() })
                            .where(
                                and(
                                    eq(studentMisconceptions.userId, input.userId),
                                    eq(studentMisconceptions.milestoneId, input.milestoneId),
                                    eq(studentMisconceptions.status, "active")
                                )
                            );
                    }
                }

                return { submissionId: row.id, problemAttemptId: attemptId, attemptNumber, route: row.route };
            });
        } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError("Failed to store submission", 500, "SUBMISSION_STORAGE_ERROR");
        }
    } else {
        let phase1: {
            submissionId: string;
            problemAttemptId: string;
            attemptNumber: number;
        };
        try {
            phase1 = await db.transaction(async (tx) => {
                const attemptId = await findOrCreateAttempt(
                    tx,
                    input.userId,
                    input.milestoneId,
                    input.problemStatement,
                    input.expectedAnswer,
                    input.sourceImagePath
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
                        content: null,
                        submissionType: "math",
                        language: null,
                        route: "processing", // temporary placeholder
                        sourceImagePath: input.sourceImagePath,
                    })
                    .returning();

                return { submissionId: row.id, problemAttemptId: attemptId, attemptNumber };
            });
        } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError("Failed to store submission", 500, "SUBMISSION_STORAGE_ERROR");
        }

        const steps = await processMathSubmission(phase1.submissionId, input.sourceImagePath, input.userId);

        const finalStep = steps.reduce((prev, current) => (prev.stepNumber > current.stepNumber) ? prev : current);

        let route = await classifySubmission({
            submissionType: "math",
            content: extractAnswerExpression(finalStep.content),
            expectedAnswer: input.expectedAnswer
        });

        // If the vision OCR successfully extracted mathematical steps from the student's handwritten work,
        // but verifyMathAnswer couldn't reduce the final line to match the placeholder expected answer,
        // it is not an unparseable system failure, it needs AI diagnosis so OttoAI can review the work.
        if (route === "unparseable" && steps.length > 0) {
            route = "needs_diagnosis";
        }

        await db.update(submissions).set({ route }).where(eq(submissions.id, phase1.submissionId));

        if (route === "correct") {
            await db.update(problemAttempts).set({ status: "resolved", updatedAt: new Date() }).where(eq(problemAttempts.id, phase1.problemAttemptId));
            if (input.milestoneId) {
                await db.update(studentMisconceptions)
                    .set({ status: "resolved", updatedAt: new Date() })
                    .where(
                        and(
                            eq(studentMisconceptions.userId, input.userId),
                            eq(studentMisconceptions.milestoneId, input.milestoneId),
                            eq(studentMisconceptions.status, "active")
                        )
                    );
            }
        }

        return {
            submissionId: phase1.submissionId,
            problemAttemptId: phase1.problemAttemptId,
            attemptNumber: phase1.attemptNumber,
            route
        };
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
