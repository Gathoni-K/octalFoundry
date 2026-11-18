import { Response, NextFunction } from "express";
import { z } from "zod";
import { createDiagnosis } from "../features/ai/conceptDiagnosis/createDiagnosis.js";
import { formatDiagnosisForStudent } from "../features/ai/conceptDiagnosis/formatDIagnosisForStudent.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError, ForbiddenError } from "../middleware/errorHandler.js";
import { db } from "../db/client.js";
import { problemAttempts } from "../db/schema/index.js";
import { eq } from "drizzle-orm";
import { getStudentWeaknesses } from "../services/studentMastery.service.js";

const createDiagnosisRequestSchema = z.object({
    submissionId: z.string().uuid(),
    problemAttemptId: z.string().uuid(),
}).strict();

export async function createDiagnosisHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const parsed = createDiagnosisRequestSchema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
}

    const userId = req.user!.id;
    const { submissionId, problemAttemptId } = parsed.data;

    try {
        const [attempt] = await db
        .select({ userId: problemAttempts.userId })
        .from(problemAttempts)
        .where(eq(problemAttempts.id, problemAttemptId));

        if (!attempt || attempt.userId !== userId) {
        next(new ForbiddenError("You do not have access to this problem attempt"));
        return;
        }

        const result = await createDiagnosis(submissionId, problemAttemptId);
        const formatted = formatDiagnosisForStudent(result);

        res.status(201).json(formatted);
    } catch (err) {
        next(err);
    }
}

export async function getStudentWeaknessesHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const userId = req.user!.id;
        const weaknesses = await getStudentWeaknesses(userId);
        res.status(200).json({ weaknesses });
    } catch (err) {
        next(err);
    }
}