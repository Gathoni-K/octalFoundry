import { db } from "../../../db/client.js";
import { paceCheckpoints } from "../../../db/schema/roadmap/paceCheckpoint.js";
import { roadmap } from "../../../db/schema/roadmap/roadmap.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq } from "drizzle-orm";

export interface SetPaceCheckpointResult {
    checkpointId: string;
    roadmapId: string;
    checkpointMilestoneId: string;
    // createdAt: Date;
}

export async function setPaceCheckpoint(
    userId: string,
    roadmapId: string,
    checkpointMilestoneId: string
): Promise<SetPaceCheckpointResult> {
    const [roadmapRow] = await db
        .select({ userId: roadmap.userId })
        .from(roadmap)
        .where(eq(roadmap.id, roadmapId));

    if (!roadmapRow) {
        throw new AppError("Roadmap not found", 404, "NOT_FOUND");
    }
    if (roadmapRow.userId !== userId) {
        throw new AppError("You do not have access to this roadmap", 403, "FORBIDDEN");
    }

    const [milestoneRow] = await db
        .select({ roadmapId: milestones.roadmapId })
        .from(milestones)
        .where(eq(milestones.id, checkpointMilestoneId));

    if (!milestoneRow) {
        throw new AppError("Milestone not found", 404, "NOT_FOUND");
    }
    if (milestoneRow.roadmapId !== roadmapId) {
        throw new AppError(
        "This milestone does not belong to the given roadmap",
        400,
        "MISMATCHED_ROADMAP"
        );
    }

    const [row] = await db.insert(paceCheckpoints)
        .values({ roadmapId, checkpointMilestoneId })
        .returning();

    return {
        checkpointId: row.id,
        roadmapId: row.roadmapId,
        checkpointMilestoneId: row.checkpointMilestoneId,
        // createdAt: row.createdAt,
    };
}