import { db } from "../../../db/client.js";
import { problemAttempts } from "../../../db/schema/conceptDiagnosis/problemAttempts.js";
import { submissions } from "../../../db/schema/conceptDiagnosis/submission.js";
import { getFrontierEligibleMilestones, FrontierMilestone } from "./getFrontierEligibleMilestones.js";
import { inArray, and, eq, ne } from "drizzle-orm";

export async function classifyFrontierMilestones(
    roadmapId: string,
    userId: string
): Promise<{ newMilestones: FrontierMilestone[]; strugglingMilestones: FrontierMilestone[] }> {
    const eligibleMilestones = await getFrontierEligibleMilestones(roadmapId, userId);

    if (eligibleMilestones.length === 0) {
        return { newMilestones: [], strugglingMilestones: [] };
    }

    const eligibleIds = eligibleMilestones.map((m) => m.id);

    // Fetch problem attempts for these milestones that are NOT resolved,
    // joined with submissions that indicate a struggle.
    //
    // Note on 'unparseable': 'unparseable' is excluded here because it reflects 
    // the system never understanding the submission at all, not specifically an 
    // OCR failure or a conceptual student struggle.
    const struggleRows = await db
        .select({
            milestoneId: problemAttempts.milestoneId,
        })
        .from(problemAttempts)
        .innerJoin(submissions, eq(submissions.problemAttemptId, problemAttempts.id))
        .where(
            and(
                eq(problemAttempts.userId, userId),
                inArray(problemAttempts.milestoneId, eligibleIds),
                ne(problemAttempts.status, "resolved"),
                inArray(submissions.route, ["needs_diagnosis", "runtime_error"])
            )
        );

    const strugglingMilestoneIds = new Set(
        struggleRows.map((row) => row.milestoneId).filter((id): id is string => id !== null)
    );

    const newMilestones: FrontierMilestone[] = [];
    const strugglingMilestones: FrontierMilestone[] = [];

    for (const milestone of eligibleMilestones) {
        if (strugglingMilestoneIds.has(milestone.id)) {
            strugglingMilestones.push(milestone);
        } else {
            newMilestones.push(milestone);
        }
    }

    return { newMilestones, strugglingMilestones };
}
