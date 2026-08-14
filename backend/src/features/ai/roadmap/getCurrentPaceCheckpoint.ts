import { db } from "../../../db/client.js";
import { paceCheckpoints } from "../../../db/schema/roadmap/paceCheckpoint.js";
import { roadmap } from "../../../db/schema/roadmap/roadmap.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq, desc } from "drizzle-orm";

export interface CurrentCheckpoint {
    checkpointMilestoneId: string;
    checkpointMilestoneOrder: number;
    source: "student" | "algorithm";
    setAt: Date;
}

export async function getCurrentPaceCheckpoint(
    roadmapId: string,
    userId: string
): Promise<CurrentCheckpoint | null> {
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

    const [row] = await db
        .select({
            checkpointMilestoneId: paceCheckpoints.checkpointMilestoneId,
            checkpointMilestoneOrder: milestones.order,
            source: paceCheckpoints.source,
            setAt: paceCheckpoints.createdAt,
        })
        .from(paceCheckpoints)
        .innerJoin(milestones, eq(milestones.id, paceCheckpoints.checkpointMilestoneId))
        .where(eq(paceCheckpoints.roadmapId, roadmapId))
        .orderBy(desc(paceCheckpoints.createdAt))
        .limit(1);

    if (!row) return null;
    return {
        ...row,
        setAt: row.setAt as Date,
    };
}