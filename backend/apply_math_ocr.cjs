const fs = require('fs');
const path = require('path');

function mkdir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function writeFile(relPath, content) {
  const fullPath = path.join(process.cwd(), relPath);
  mkdir(path.dirname(fullPath));
  fs.writeFileSync(fullPath, content);
  console.log('Created:', relPath);
}

function patchFile(relPath, search, replace) {
  const fullPath = path.join(process.cwd(), relPath);
  let content = fs.readFileSync(fullPath, 'utf8');
  content = content.replace(search, replace);
  fs.writeFileSync(fullPath, content);
  console.log('Patched:', relPath);
}

// 1. mathExtractionSchema.ts
writeFile('src/features/ai/mathOcr/mathExtractionSchema.ts', `import { z } from "zod";

export const mathExtractionSchema = z.object({
    steps: z.array(z.object({
        stepNumber: z.number().int().positive(),
        content: z.string().describe("The transcribed mathematical content of that step. Transcribe what the student wrote; do not evaluate correctness."),
        confidence: z.enum(["low", "medium", "high"]).describe("Report honest uncertainty on illegible handwriting rather than guess.")
    }))
});
export type MathExtractionGeneration = z.infer<typeof mathExtractionSchema>;
`);

// 2. extractMathSubmission.ts
writeFile('src/features/ai/mathOcr/extractMathSubmission.ts', `import { generateObject, NoObjectGeneratedError } from "ai";
import { mathExtractionSchema, type MathExtractionGeneration } from "./mathExtractionSchema.js";
import { AIProviderError } from "../../../middlewares/errorHandler.js";

export async function extractMathSubmission(imageUrl: string): Promise<MathExtractionGeneration> {
    try {
        const { object } = await generateObject({
            model: 'google/gemini-2.5-flash',
            schema: mathExtractionSchema,
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Extract every mathematical step from this submission. Transcribe exactly what the student wrote, step by step. Do not solve or correct the math. If handwriting is illegible, mark confidence as low or medium instead of guessing."
                        },
                        { type: "image", image: imageUrl }
                    ]
                }
            ]
        });
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI could not extract a valid math step structure from the image");
        }
        throw new AIProviderError("Math extraction failed");
    }
}
`);

// 3. processMathSubmission.ts
writeFile('src/features/ai/mathOcr/processMathSubmission.ts', `import { db } from "../../../db/client.js";
import { submissions } from "../../../db/schema/index.js";
import { mathSubmissionSteps } from "../../../db/schema/index.js";
import { extractMathSubmission } from "./extractMathSubmission.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { AppError } from "../../../middlewares/errorHandler.js";
import { eq } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";

const SIGNED_URL_EXPIRY_SECONDS = 60 * 5;

export async function processMathSubmission(submissionId: string, sourceImagePath: string) {
    try {
        const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
            .from("math-submissions")
            .createSignedUrl(sourceImagePath, SIGNED_URL_EXPIRY_SECONDS);

        if (signedUrlError || !signedUrlData) {
            throw new AppError("Failed to access uploaded image", 500, "STORAGE_ERROR");
        }

        const generated = await extractMathSubmission(signedUrlData.signedUrl);

        type NewStep = InferInsertModel<typeof mathSubmissionSteps>;

        const insertedSteps = await db.insert(mathSubmissionSteps)
            .values(generated.steps.map(s => ({
                submissionId,
                stepNumber: s.stepNumber,
                content: s.content,
                confidence: s.confidence,
                confirmed: s.confidence === "high"
            })))
            .returning();

        const sortedSteps = [...insertedSteps].sort((a, b) => a.stepNumber - b.stepNumber);
        const concatenatedText = sortedSteps.map(s => \`Step \${s.stepNumber}: \${s.content}\`).join("\\n");

        await db.update(submissions)
            .set({ content: concatenatedText })
            .where(eq(submissions.id, submissionId));

        return insertedSteps;
    } catch (err) {
        await db.update(submissions)
            .set({ route: "unparseable" })
            .where(eq(submissions.id, submissionId))
            .catch((updateErr) =>
                console.error(\`Also failed to mark submission \${submissionId} as unparseable:\`, updateErr)
            );

        if (err instanceof AppError) throw err;
        throw new AppError("Failed to process math submission", 500, "MATH_PROCESSING_ERROR");
    }
}
`);

// 4. confirmMathSubmissionStep.ts
writeFile('src/features/ai/mathOcr/confirmMathSubmissionStep.ts', `import { db } from "../../../db/client.js";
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
`);

// 5. mathSubmissionController.ts
writeFile('src/controllers/mathSubmissionController.ts', `import { Response, NextFunction } from "express";
import { z } from "zod";
import { confirmMathSubmissionStep } from "../features/ai/mathOcr/confirmMathSubmissionStep.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";
import { ValidationError } from "../middlewares/errorHandler.js";

const confirmMathStepRequestSchema = z.object({
    content: z.string().optional(),
    confidence: z.enum(["low", "medium", "high"]).optional(),
}).strict();

export async function confirmMathSubmissionStepHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const paramsSchema = z.object({ stepId: z.string().uuid() });
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
        next(new ValidationError("Invalid step id"));
        return;
    }

    const parsedBody = confirmMathStepRequestSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
        const firstIssue = parsedBody.error.issues[0];
        next(new ValidationError(\`Invalid request body: \${firstIssue.path.join(".")} — \${firstIssue.message}\`));
        return;
    }

    const userId = req.user!.id;

    try {
        await confirmMathSubmissionStep(userId, parsedParams.data.stepId, parsedBody.data);
        res.status(204).send();
    } catch (err) {
        next(err);
    }
}
`);

// 6. mathSubmissionRateLimit.ts
writeFile('src/middlewares/mathSubmissionRateLimit.ts', `import rateLimit from "express-rate-limit";
import { NextFunction } from "express";
import { AuthenticatedRequest } from "./authMiddleware.js";
import { RateLimitError } from "./errorHandler.js";

export const mathSubmissionRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
    keyGenerator: (req: AuthenticatedRequest) => req.user?.id ?? "anonymous",
    handler: (_req, _res, next: NextFunction) => {
        next(new RateLimitError("Too many math submissions — please wait before trying again"));
    },
    standardHeaders: true,
    legacyHeaders: false,
});
`);

// 7. extractMathSubmission.test.ts
writeFile('src/routing/tests/mathOcr/extractMathSubmission.test.ts', `import { describe, it, expect, vi, beforeEach } from "vitest";
import { extractMathSubmission } from "../../../features/ai/mathOcr/extractMathSubmission.js";
import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middlewares/errorHandler.js";

describe("extractMathSubmission", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns valid extraction steps on success", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { steps: [{ stepNumber: 1, content: "x = 5", confidence: "high" }] }
        } as any);

        const result = await extractMathSubmission("https://example.com/img.jpg");
        expect(result.steps[0].content).toBe("x = 5");
    });

    it("rethrows NoObjectGeneratedError as AIProviderError", async () => {
        const err = new Error("Failed");
        Object.setPrototypeOf(err, NoObjectGeneratedError.prototype);
        vi.mocked(generateObject).mockRejectedValueOnce(err);

        await expect(extractMathSubmission("https://example.com/img.jpg")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "AI could not extract a valid math step structure from the image"
        });
    });

    it("rethrows generic error as AIProviderError", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(new Error("Generic error"));
        await expect(extractMathSubmission("https://example.com/img.jpg")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "Math extraction failed"
        });
    });
});
`);

// 8. processMathSubmission.test.ts
writeFile('src/routing/tests/mathOcr/processMathSubmission.test.ts', `import { describe, it, expect, vi, beforeEach } from "vitest";
import { processMathSubmission } from "../../../features/ai/mathOcr/processMathSubmission.js";
import { extractMathSubmission } from "../../../features/ai/mathOcr/extractMathSubmission.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { db } from "../../../db/client.js";
import { AppError } from "../../../middlewares/errorHandler.js";

vi.mock("../../../features/ai/mathOcr/extractMathSubmission", () => ({ extractMathSubmission: vi.fn() }));
vi.mock("../../../db/client", () => ({
    db: { insert: vi.fn(), update: vi.fn() }
}));
vi.mock("../../../lib/supabaseAdmin", () => ({
    supabaseAdmin: { storage: { from: vi.fn() } }
}));

function insertChain(rows: any[]) {
    return { values: vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue(rows) }) };
}

function updateChain() {
    return { set: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ catch: vi.fn() }) }) };
}

describe("processMathSubmission", () => {
    beforeEach(() => {
        vi.mocked(extractMathSubmission).mockReset();
        vi.mocked(db.insert).mockReset();
        vi.mocked(db.update).mockReset();
        vi.mocked(supabaseAdmin.storage.from).mockReset();
    });

    it("processes successfully, marking high confidence as confirmed", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "http://test.url" }, error: null })
        } as any);

        vi.mocked(extractMathSubmission).mockResolvedValueOnce({
            steps: [
                { stepNumber: 1, content: "x=1", confidence: "high" },
                { stepNumber: 2, content: "x=2", confidence: "low" }
            ]
        });

        vi.mocked(db.insert).mockReturnValueOnce(insertChain([
            { id: "s1", stepNumber: 1, content: "x=1", confidence: "high", confirmed: true },
            { id: "s2", stepNumber: 2, content: "x=2", confidence: "low", confirmed: false }
        ]) as any);

        vi.mocked(db.update).mockReturnValueOnce(updateChain() as any);

        const result = await processMathSubmission("sub-1", "user-1/test.jpg");
        expect(result.length).toBe(2);
        expect(result[0].confirmed).toBe(true);
        expect(result[1].confirmed).toBe(false);
    });

    it("throws STORAGE_ERROR and updates route to unparseable on signed URL failure", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: null, error: new Error("storage err") })
        } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await expect(processMathSubmission("sub-1", "user-1/test.jpg")).rejects.toMatchObject({
            code: "STORAGE_ERROR"
        });
        expect(updateMock.set).toHaveBeenCalledWith({ route: "unparseable" });
    });

    it("logs, sets unparseable, and rethrows AIProviderError on extraction failure", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "http://test.url" }, error: null })
        } as any);

        vi.mocked(extractMathSubmission).mockRejectedValueOnce(new AppError("fail", 502, "AI_PROVIDER_ERROR"));

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await expect(processMathSubmission("sub-1", "user-1/test.jpg")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR"
        });
        expect(updateMock.set).toHaveBeenCalledWith({ route: "unparseable" });
    });

    it("catches DB insert failure, sets unparseable, rethrows as MATH_PROCESSING_ERROR", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "http://test.url" }, error: null })
        } as any);

        vi.mocked(extractMathSubmission).mockResolvedValueOnce({ steps: [] });

        vi.mocked(db.insert).mockReturnValueOnce({
            values: vi.fn().mockReturnValue({ returning: vi.fn().mockRejectedValue(new Error("db down")) })
        } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await expect(processMathSubmission("sub-1", "user-1/test.jpg")).rejects.toMatchObject({
            code: "MATH_PROCESSING_ERROR"
        });
        expect(updateMock.set).toHaveBeenCalledWith({ route: "unparseable" });
    });
});
`);

// 9. confirmMathSubmissionStep.test.ts
writeFile('src/routing/tests/mathOcr/confirmMathSubmissionStep.test.ts', `import { describe, it, expect, vi, beforeEach } from "vitest";
import { confirmMathSubmissionStep } from "../../../features/ai/mathOcr/confirmMathSubmissionStep.js";
import { db } from "../../../db/client.js";

vi.mock("../../../db/client", () => ({
    db: { select: vi.fn(), update: vi.fn() }
}));

function selectSingleRow(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
                innerJoin: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue(rows)
                })
            })
        })
    };
}

function updateChain() {
    return { set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) };
}

describe("confirmMathSubmissionStep", () => {
    beforeEach(() => {
        vi.mocked(db.select).mockReset();
        vi.mocked(db.update).mockReset();
    });

    it("throws NOT_FOUND when step missing", async () => {
        vi.mocked(db.select).mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue([])
            })
        } as any);
        await expect(confirmMathSubmissionStep("u1", "s1")).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("throws FORBIDDEN when ownership mismatches", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue([{ submissionId: "sub1" }])
                })
            } as any)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    innerJoin: vi.fn().mockReturnValue({
                        where: vi.fn().mockResolvedValue([{ userId: "someone-else" }])
                    })
                })
            } as any);

        await expect(confirmMathSubmissionStep("u1", "s1")).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("updates confirmed: true when valid and no corrections", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue([{ submissionId: "sub1" }])
                })
            } as any)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    innerJoin: vi.fn().mockReturnValue({
                        where: vi.fn().mockResolvedValue([{ userId: "u1" }])
                    })
                })
            } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await confirmMathSubmissionStep("u1", "s1");
        expect(updateMock.set).toHaveBeenCalledWith({ confirmed: true });
    });

    it("spreads corrections and confirms", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue([{ submissionId: "sub1" }])
                })
            } as any)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    innerJoin: vi.fn().mockReturnValue({
                        where: vi.fn().mockResolvedValue([{ userId: "u1" }])
                    })
                })
            } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await confirmMathSubmissionStep("u1", "s1", { content: "fixed" });
        expect(updateMock.set).toHaveBeenCalledWith({ content: "fixed", confirmed: true });
    });
});
`);

// 10. mathSubmissionController.test.ts
writeFile('src/routing/tests/mathOcr/mathSubmissionController.test.ts', `import { describe, it, expect, vi } from "vitest";
import { confirmMathSubmissionStepHandler } from "../../../controllers/mathSubmissionController.js";
import { confirmMathSubmissionStep } from "../../../features/ai/mathOcr/confirmMathSubmissionStep.js";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middlewares/authMiddleware.js";

vi.mock("../../../features/ai/mathOcr/confirmMathSubmissionStep", () => ({ confirmMathSubmissionStep: vi.fn() }));

function mockRes() {
    return {
        status: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis()
    } as unknown as Response;
}

describe("confirmMathSubmissionStepHandler", () => {
    it("rejects invalid stepId UUID", async () => {
        const req = { params: { stepId: "not-uuid" }, body: {}, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects invalid confirm body", async () => {
        const req = { params: { stepId: "123e4567-e89b-12d3-a456-426614174000" }, body: { bad: "field" }, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("returns 204 on success", async () => {
        vi.mocked(confirmMathSubmissionStep).mockResolvedValueOnce(undefined);
        const req = { params: { stepId: "123e4567-e89b-12d3-a456-426614174000" }, body: { content: "y" }, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(res.status).toHaveBeenCalledWith(204);
    });

    it("forwards service errors to next", async () => {
        const serviceError = new Error("boom");
        vi.mocked(confirmMathSubmissionStep).mockRejectedValueOnce(serviceError);
        const req = { params: { stepId: "123e4567-e89b-12d3-a456-426614174000" }, body: {}, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(next).toHaveBeenCalledWith(serviceError);
    });
});
`);

// 11. submitForRouting.ts (Full rewrite)
writeFile('src/routing/submitForRouting.ts', `import { db } from "../db/client.js";
import { submissions } from "../db/schema/index.js";
import { problemAttempts } from "../db/schema/index.js";
import { classifySubmission, ClassifyInput } from "./classifySubmission.js";
import { processMathSubmission } from "../features/ai/mathOcr/processMathSubmission.js";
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
    sourceImagePath: string;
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
            milestoneId ? eq(problemAttempts.milestoneId, milestoneId) : sql\`\${problemAttempts.milestoneId} IS NULL\`,
            eq(problemAttempts.status, "in_progress")
        )
        )
        .for("update")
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
    if (input.submissionType === "code") {
        const classifyInput: ClassifyInput = { submissionType: "code", content: input.content, expectedAnswer: input.expectedAnswer, language: input.language };
        const route = await classifySubmission(classifyInput);

        try {
            return await db.transaction(async (tx) => {
                const attemptId = await findOrCreateAttempt(tx, input.userId, input.milestoneId, input.problemStatement, input.expectedAnswer);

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
                }

                return { submissionId: row.id, problemAttemptId: attemptId, attemptNumber, route: row.route };
            });
        } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError("Failed to store submission", 500, "SUBMISSION_STORAGE_ERROR");
        }
    } else {
        let phase1;
        try {
            phase1 = await db.transaction(async (tx) => {
                const attemptId = await findOrCreateAttempt(tx, input.userId, input.milestoneId, input.problemStatement, input.expectedAnswer);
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
                        route: "unparseable", // temporary placeholder
                    })
                    .returning();

                return { submissionId: row.id, problemAttemptId: attemptId, attemptNumber };
            });
        } catch (err) {
            if (err instanceof AppError) throw err;
            throw new AppError("Failed to store submission", 500, "SUBMISSION_STORAGE_ERROR");
        }

        const steps = await processMathSubmission(phase1.submissionId, input.sourceImagePath);

        const finalStep = steps.reduce((prev, current) => (prev.stepNumber > current.stepNumber) ? prev : current);

        const route = await classifySubmission({
            submissionType: "math",
            content: finalStep.content,
            expectedAnswer: input.expectedAnswer
        });

        await db.update(submissions).set({ route }).where(eq(submissions.id, phase1.submissionId));

        if (route === "correct") {
            await db.update(problemAttempts).set({ status: "resolved", updatedAt: new Date() }).where(eq(problemAttempts.id, phase1.problemAttemptId));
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
`);

// 12. submitForRouting.test.ts (Full rewrite)
writeFile('src/routing/tests/submitForRouting.test.ts', `import { describe, it, expect, vi, beforeEach } from "vitest";
import { submitForRouting } from "../submitForRouting.js";
import { classifySubmission } from "../classifySubmission.js";
import { processMathSubmission } from "../../features/ai/mathOcr/processMathSubmission.js";
import { db } from "../../db/client.js";

vi.mock("../classifySubmission", () => ({ classifySubmission: vi.fn() }));
vi.mock("../../features/ai/mathOcr/processMathSubmission", () => ({ processMathSubmission: vi.fn() }));
vi.mock("../../db/client", () => ({
    db: { transaction: vi.fn(), insert: vi.fn(), update: vi.fn() },
}));

function selectExistingAttemptChain(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
                for: vi.fn().mockReturnValue({
                    limit: vi.fn().mockResolvedValue(rows),
                }),
            }),
        }),
    };
}

function selectCountChain(rows: any[]) {
    return { from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(rows) }) };
}

function insertChain(rows: any[]) {
    return { values: vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue(rows) }) };
}

function updateChain() {
    return { set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) };
}

function buildTx(opts: {
    existingAttempt?: any[];
    newAttempt?: any[];
    existingCount?: number;
    newSubmission?: any[];
}) {
    const tx: any = {
        select: vi.fn()
            .mockReturnValueOnce(selectExistingAttemptChain(opts.existingAttempt ?? []))
            .mockReturnValueOnce(selectCountChain([{ value: opts.existingCount ?? 0 }])),
        insert: vi.fn(),
        update: vi.fn().mockReturnValueOnce(updateChain()),
    };

    const inserts: any[] = [];
    if (!opts.existingAttempt?.length) {
        inserts.push(insertChain(opts.newAttempt ?? [{ id: "attempt-1" }]));
    }
    inserts.push(insertChain(opts.newSubmission ?? [{ id: "sub-1", route: "correct" }]));

    inserts.forEach((chain) => tx.insert.mockReturnValueOnce(chain));
    return tx;
}

describe("submitForRouting", () => {
    beforeEach(() => {
        vi.mocked(classifySubmission).mockReset();
        vi.mocked(processMathSubmission).mockReset();
        vi.mocked(db.transaction).mockReset();
        vi.mocked(db.update).mockReset();
    });

    it("inserts a code submission with language set and returns the route", async () => {
        vi.mocked(classifySubmission).mockResolvedValueOnce("correct");

        const tx = buildTx({
            existingAttempt: [],
            newAttempt: [{ id: "attempt-1" }],
            existingCount: 0,
            newSubmission: [{ id: "sub-1", route: "correct" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        const result = await submitForRouting({
            userId: "user-1",
            submissionType: "code",
            problemStatement: "Print 42",
            content: "print(42)",
            expectedAnswer: "42",
            language: "python",
        });

        expect(result).toEqual({
            submissionId: "sub-1",
            problemAttemptId: "attempt-1",
            attemptNumber: 1,
            route: "correct",
        });
    });

    it("processes math submission via two phases and sets final route", async () => {
        vi.mocked(processMathSubmission).mockResolvedValueOnce([{ stepNumber: 1, content: "4", confidence: "high", id: "s1", submissionId: "sub-2", confirmed: true }] as any);
        vi.mocked(classifySubmission).mockResolvedValueOnce("correct");
        vi.mocked(db.update).mockReturnValue(updateChain() as any);

        const tx = buildTx({
            existingAttempt: [],
            newAttempt: [{ id: "attempt-2" }],
            existingCount: 0,
            newSubmission: [{ id: "sub-2", route: "unparseable" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        const result = await submitForRouting({
            userId: "user-1",
            submissionType: "math",
            problemStatement: "Solve for x",
            sourceImagePath: "user-1/test.jpg",
            expectedAnswer: "4",
        });

        expect(result.route).toBe("correct");
        expect(processMathSubmission).toHaveBeenCalledWith("sub-2", "user-1/test.jpg");
    });

    it("leaves math submission as unparseable if AI processing throws", async () => {
        vi.mocked(processMathSubmission).mockRejectedValueOnce(new Error("AI dead"));

        const tx = buildTx({
            existingAttempt: [],
            newAttempt: [{ id: "attempt-2" }],
            existingCount: 0,
            newSubmission: [{ id: "sub-2", route: "unparseable" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        await expect(
            submitForRouting({
                userId: "user-1",
                submissionType: "math",
                problemStatement: "Solve",
                sourceImagePath: "user-1/test.jpg",
                expectedAnswer: "4",
            })
        ).rejects.toThrow("AI dead");

        expect(classifySubmission).not.toHaveBeenCalled();
    });

    it("wraps a transaction failure as SUBMISSION_STORAGE_ERROR", async () => {
        vi.mocked(db.transaction).mockRejectedValueOnce(new Error("db down"));

        await expect(
            submitForRouting({
                userId: "user-1",
                submissionType: "math",
                problemStatement: "Solve for x",
                sourceImagePath: "user-1/test.jpg",
                expectedAnswer: "4",
            })
        ).rejects.toMatchObject({ code: "SUBMISSION_STORAGE_ERROR" });
    });
});
`);

// Patches
const diagContent = fs.readFileSync('src/features/ai/conceptDiagnosis/generateDiagnosis.ts', 'utf8');
if (!diagContent.includes('content: string | null;')) {
    patchFile('src/features/ai/conceptDiagnosis/generateDiagnosis.ts', 'content: string;', 'content: string | null;');
}
if (!diagContent.includes('"[transcription pending or unavailable]"')) {
    patchFile('src/features/ai/conceptDiagnosis/generateDiagnosis.ts', 'map((s) => \`Attempt \${s.attemptNumber} (\${s.route}):\\n\${s.content}\`)', 'map((s) => \`Attempt \${s.attemptNumber} (\${s.route}):\\n\${s.content ?? "[transcription pending or unavailable]"}\`)');
}

const subCtrlContent = fs.readFileSync('src/controllers/submissionsController.ts', 'utf8');
if (!subCtrlContent.includes('sourceImagePath: z.string().min(1),')) {
    patchFile('src/controllers/submissionsController.ts', 
        'content: z.string().min(1),\\n        expectedAnswer: z.string().min(1),',
        'sourceImagePath: z.string().min(1),\\n        expectedAnswer: z.string().min(1),'
    );
}

const subRoutesContent = fs.readFileSync('src/routes/submissionRoutes.ts', 'utf8');
if (!subRoutesContent.includes('confirmMathSubmissionStepHandler')) {
    patchFile('src/routes/submissionRoutes.ts', 
        'import { submissionRateLimit } from "../middlewares/submissionRateLimit.js";',
        'import { submissionRateLimit } from "../middlewares/submissionRateLimit.js";\\nimport { confirmMathSubmissionStepHandler } from "../controllers/mathSubmissionController.js";'
    );
    patchFile('src/routes/submissionRoutes.ts',
        'export default router;',
        'router.patch("/math-submission-steps/:stepId/confirm", confirmMathSubmissionStepHandler);\\n\\nexport default router;'
    );
}
