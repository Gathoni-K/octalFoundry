import { db } from "../../../db/client.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { milestoneDependencies } from "../../../db/schema/roadmap/milestoneDependencies.js";
import { getCurrentPaceCheckpoint } from "./getCurrentPaceCheckpoint.js";
import { eq, and, ne, lte, notInArray, inArray } from "drizzle-orm";

export interface FrontierMilestone {
    id: string;
    title: string;
    order: number;
}

export async function getFrontierEligibleMilestones(roadmapId: string, userId: string): Promise<FrontierMilestone[]> {
    const checkpoint = await getCurrentPaceCheckpoint(roadmapId, userId);

    if (!checkpoint) {
        return []; 
    }

    
    const candidates = await db
        .select({ id: milestones.id, title: milestones.title, order: milestones.order })
        .from(milestones)
        .where(
        and(
            eq(milestones.roadmapId, roadmapId),
            lte(milestones.order, checkpoint.checkpointMilestoneOrder),
            ne(milestones.progress, "completed")
        )
        );

    if (candidates.length === 0) return [];

    const candidateIds = candidates.map((c) => c.id);


    const relevantDeps = await db
        .select({
        milestoneId: milestoneDependencies.milestoneId,
        dependsOnMilestoneId: milestoneDependencies.dependsOnMilestoneId,
        })
        .from(milestoneDependencies)
        .where(inArray(milestoneDependencies.milestoneId, candidateIds));

    if (relevantDeps.length === 0) {
    
    return candidates;
}


    const prerequisiteIds = [...new Set(relevantDeps.map((d) => d.dependsOnMilestoneId))];
    const incompletePrereqs = await db
        .select({ id: milestones.id })
        .from(milestones)
        .where(and(inArray(milestones.id, prerequisiteIds), ne(milestones.progress, "completed")));

    const incompleteIds = new Set(incompletePrereqs.map((m) => m.id));

    const milestonesWithIncompleteDeps = new Set(
        relevantDeps
            .filter((d) => incompleteIds.has(d.dependsOnMilestoneId))
            .map((d) => d.milestoneId)
    );

    return candidates.filter((c) => !milestonesWithIncompleteDeps.has(c.id));
}