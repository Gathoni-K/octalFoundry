import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { probeEvaluationSchema } from "./probeSchema.js";
import { z } from "zod";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";
import { db } from "../../../db/client.js";
import { studentMisconceptions } from "../../../db/schema/index.js";
import { eq, and, sql } from "drizzle-orm";

export interface EvaluateProbeResponseInput {
    question: string;
    response: string;
    questionType?: "multiple_choice" | "free_text";
    selectedOption?: string;
    correctAnswer?: string;
    userId?: string;
    milestoneId?: string;
    misconception?: string;
}

export async function evaluateProbeResponse(input: EvaluateProbeResponseInput): Promise<z.infer<typeof probeEvaluationSchema>> {
    try {
        let object: z.infer<typeof probeEvaluationSchema>;

        const isMultipleChoice =
            (input.questionType === "multiple_choice" || input.selectedOption !== undefined) &&
            input.correctAnswer !== undefined;

        if (isMultipleChoice) {
            const chosen = (input.selectedOption ?? input.response).trim().toLowerCase();
            const expected = input.correctAnswer!.trim().toLowerCase();
            object =
                chosen === expected
                    ? { assessment: "solid", remark: "Correct! Well done." }
                    : { assessment: "weak", remark: "Not quite — review this concept and try again." };
        } else {
            const result = await withRetry(() => generateObject({
                model: models.fastInstruct,
                schema: probeEvaluationSchema,
                prompt: `Evaluate the student's response to the concept check-in question.
            
Question: ${input.question}
Student Response: ${input.response}

Assess if the student's understanding is "solid", "partial", or "weak", and provide a brief encouraging remark to show the student.`,
            }));
            object = result.object;
            await trackAIUsage(input.userId, "probe_evaluation", MODEL_IDS.fastInstruct, result.usage);
        }

        if (input.userId && input.milestoneId) {
            try {
                if (object.assessment === "solid") {
                    const conditions = [
                        eq(studentMisconceptions.userId, input.userId),
                        eq(studentMisconceptions.milestoneId, input.milestoneId),
                        eq(studentMisconceptions.status, "active"),
                    ];
                    if (input.misconception) {
                        conditions.push(eq(studentMisconceptions.misconception, input.misconception));
                    }
                    await db.update(studentMisconceptions)
                        .set({ status: "resolved", updatedAt: new Date() })
                        .where(and(...conditions));
                } else if (object.assessment === "weak") {
                    if (input.misconception) {
                        await db.insert(studentMisconceptions)
                            .values({
                                userId: input.userId,
                                milestoneId: input.milestoneId,
                                misconception: input.misconception,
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
                    } else {
                        await db.update(studentMisconceptions)
                            .set({
                                frequency: sql`${studentMisconceptions.frequency} + 1`,
                                lastObservedAt: sql`now()`,
                                status: "active",
                                updatedAt: sql`now()`,
                            })
                            .where(
                                and(
                                    eq(studentMisconceptions.userId, input.userId),
                                    eq(studentMisconceptions.milestoneId, input.milestoneId),
                                    eq(studentMisconceptions.status, "active")
                                )
                            );
                    }
                }
            } catch (dbErr) {
                console.error("Failed to update student mastery feedback:", dbErr);
            }
        }

        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI failed to evaluate the probe response object");
        }
        throw new AIProviderError("AI provider error during probe response evaluation");
    }
}
