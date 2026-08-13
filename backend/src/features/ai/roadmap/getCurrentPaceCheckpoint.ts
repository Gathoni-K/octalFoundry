import { db } from "../../../db/client.js";
import { paceCheckpoints } from "../../../db/schema/roadmap/paceCheckpoint.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { eq, desc } from "drizzle-orm";

export interface CurrentCheckpoint {
    checkpointMilestoneId: string;
    checkpointMilestoneOrder: number;
    setAt: Date;
}

export async function getCurrentPaceCheckpoint(roadmapId: string): Promise<CurrentCheckpoint | null> {
    const [row] = await db
        .select({
        checkpointMilestoneId: paceCheckpoints.checkpointMilestoneId,
        checkpointMilestoneOrder: milestones.order,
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