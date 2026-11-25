import { db } from "../../../db/client.js";
import { submissions } from "../../../db/schema/index.js";
import { mathSubmissionSteps } from "../../../db/schema/index.js";
import { extractMathSubmission } from "./extractMathSubmission.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";

const SIGNED_URL_EXPIRY_SECONDS = 60 * 5;

export async function processMathSubmission(submissionId: string, sourceImagePath: string, userId?: string) {
    try {
        const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
            .from("math-submissions")
            .createSignedUrl(sourceImagePath, SIGNED_URL_EXPIRY_SECONDS);

        if (signedUrlError || !signedUrlData) {
            throw new AppError("Failed to access uploaded image", 500, "STORAGE_ERROR");
        }

        const generated = await extractMathSubmission(signedUrlData.signedUrl, userId);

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
        const concatenatedText = sortedSteps.map(s => `Step ${s.stepNumber}: ${s.content}`).join("\n");

        await db.update(submissions)
            .set({ content: concatenatedText })
            .where(eq(submissions.id, submissionId));

        return insertedSteps;
    } catch (err) {
        await db.update(submissions)
            .set({ route: "unparseable" })
            .where(eq(submissions.id, submissionId))
            .catch((updateErr) =>
                console.error(`Also failed to mark submission ${submissionId} as unparseable:`, updateErr)
            );

        if (err instanceof AppError) throw err;
        throw new AppError("Failed to process math submission", 500, "MATH_PROCESSING_ERROR");
    }
}
