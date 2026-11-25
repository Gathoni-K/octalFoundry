import { db } from "../../../db/client.js";
import { conceptProbes } from "../../../db/schema/syncProbe/conceptProbes.js";
import { eq } from "drizzle-orm";
import { NotFoundError, ForbiddenError, AppError } from "../../../middleware/errorHandler.js";
import { evaluateProbeResponse } from "./evaluateProbeResponse.js";
import { checkRemarkTone } from "../hintGeneration/toneGuardrail.js";

export async function submitProbeResponse(probeId: string, userId: string, response: string) {
    const probeRows = await db
        .select()
        .from(conceptProbes)
        .where(eq(conceptProbes.id, probeId));

    if (probeRows.length === 0) {
        throw new NotFoundError("Probe not found");
    }

    const probe = probeRows[0];

    if (probe.userId !== userId) {
        throw new ForbiddenError("You do not have permission to answer this probe");
    }

    if (probe.response !== null) {
        throw new AppError("This probe has already been answered.", 409, "PROBE_ALREADY_ANSWERED");
    }

    await db.update(conceptProbes)
        .set({ response })
        .where(eq(conceptProbes.id, probeId));

    const evaluation = await evaluateProbeResponse({
        question: probe.question,
        response,
        userId,
        milestoneId: probe.milestoneId,
        misconception: probe.misconception ?? undefined,
    });

    const toneCheck = await checkRemarkTone(evaluation.remark, userId);
    const finalRemark = toneCheck.passed ? evaluation.remark : "Keep exploring — every attempt builds understanding.";

    const [updated] = await db.update(conceptProbes)
        .set({
            assessment: evaluation.assessment,
            remark: finalRemark,
            answeredAt: new Date()
        })
        .where(eq(conceptProbes.id, probeId))
        .returning();

    return updated;
}
