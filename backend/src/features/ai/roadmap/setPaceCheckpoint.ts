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
    source: "student" | "algorithm";
}

interface SetPaceCheckpointStudentParams {
    source: "student";
    userId: string;
    roadmapId: string;
    checkpointMilestoneId: string;
}

interface SetPaceCheckpointAlgorithmParams {
    source: "algorithm";
    roadmapId: string;
    checkpointMilestoneId: string;
}

type SetPaceCheckpointParams = SetPaceCheckpointStudentParams | SetPaceCheckpointAlgorithmParams;

export async function setPaceCheckpoint(
    params: SetPaceCheckpointParams
): Promise<SetPaceCheckpointResult> {
    const { roadmapId, checkpointMilestoneId, source } = params;

    const [roadmapRow] = await db
        .select({ userId: roadmap.userId })
        .from(roadmap)
        .where(eq(roadmap.id, roadmapId));

    if (!roadmapRow) {
        throw new AppError("Roadmap not found", 404, "NOT_FOUND");
    }

    if (source === "student" && roadmapRow.userId !== params.userId) {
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
        .values({ roadmapId, checkpointMilestoneId, source })
        .returning();

    if (!row) {
        throw new AppError("Failed to save pace checkpoint", 500, "CHECKPOINT_SAVE_FAILED");
    }

    return {
        checkpointId: row.id,
        roadmapId: row.roadmapId,
        checkpointMilestoneId: row.checkpointMilestoneId,
        source: row.source,
    };
}
