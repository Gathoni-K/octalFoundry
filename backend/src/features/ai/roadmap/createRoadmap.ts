import { db } from "../../../db/client.js";
import { roadmap } from "../../../db/schema/roadmap/roadmap.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { milestoneDependencies } from "../../../db/schema/roadmap/milestoneDependencies.js";
import { generateRoadmap } from "./generateRoadmap.js";
import { eq } from "drizzle-orm";

export async function createRoadmap(userId: string, topic: string): Promise<string> {
    const [roadmapRow] = await db.insert(roadmap)
    .values({ userId, topic, status: "generating" })
    .returning();


    try {
    const { data: generated, wasTruncated } = await generateRoadmap(topic);
    

    const insertedMilestones = await db.insert(milestones)
    
        .values(
        generated.milestones.map((m) => ({
            roadmapId: roadmapRow.id,
            title: m.title,
            description: m.description,
            order: m.order,
        }))
        )
        .returning();

    
    const orderToId = new Map<number, string>(
        insertedMilestones.map((row) => [row.order, row.id])
    );

    const dependencyRows: { milestoneId: string; dependsOnMilestoneId: string }[] =
        generated.milestones.flatMap((m) => {
        const milestoneId = orderToId.get(m.order);
        if (!milestoneId) return [];

        return m.dependsOnOrder
            .map((depOrder) => orderToId.get(depOrder))
            .filter((id): id is string => id !== undefined)
            .map((dependsOnMilestoneId) => ({ milestoneId, dependsOnMilestoneId }));
        });

        if (dependencyRows.length > 0) {
        await db.insert(milestoneDependencies).values(dependencyRows);
    }

    await db.update(roadmap)
        .set({
            status: "active",
            stepCount: insertedMilestones.length,
            updatedAt: new Date(),
        })
        .where(eq(roadmap.id, roadmapRow.id));

        return roadmapRow.id;
    } catch (err) {

        try {
        await db.update(roadmap)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(roadmap.id, roadmapRow.id));
    } catch (updateErr) {
        console.error(`Also failed to mark roadmap ${roadmapRow.id} as failed:`, updateErr);
    }

    // leaves the row visibly stuck in "generating" rather than silently orphaned,
    // real cleanup/retry handling is the Week 3 fallback pattern, not solved here
    console.error(`Roadmap generation failed for roadmap ${roadmapRow.id}:`, err);
    throw err;
    }
}