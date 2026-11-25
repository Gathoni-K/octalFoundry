import { db } from "../../../db/client.js";
import { roadmap } from "../../../db/schema/roadmap/roadmap.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { milestoneDependencies } from "../../../db/schema/roadmap/milestoneDependencies.js";
import { generateRoadmap } from "./generateRoadmap.js";
import { eq } from "drizzle-orm";

import { AppError } from "../../../middleware/errorHandler.js";

async function executeGeneration(roadmapId: string, topic: string, userId?: string): Promise<void> {
    try {
        const { data: generated } = await generateRoadmap(topic, userId);
        
        const insertedMilestones = await db.insert(milestones)
            .values(
                generated.milestones.map((m) => ({
                    roadmapId: roadmapId,
                    title: m.title,
                    description: m.description,
                    order: m.order,
                    category: m.category || "Foundations",
                    tools: m.tools && m.tools.length > 0 ? m.tools : [],
                    projectIdea: m.projectIdea || null,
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
            .where(eq(roadmap.id, roadmapId));

    } catch (err) {
        try {
            await db.update(roadmap)
                .set({ status: "failed", updatedAt: new Date() })
                .where(eq(roadmap.id, roadmapId));
        } catch (updateErr) {
            console.error(`Also failed to mark roadmap ${roadmapId} as failed:`, updateErr);
        }

        console.error(`Roadmap generation failed for roadmap ${roadmapId}:`, err);
        throw err;
    }
}

export async function createRoadmap(
    userId: string,
    topic: string,
    type: "academic" | "industry" = "industry"
): Promise<string> {
    const [roadmapRow] = await db.insert(roadmap)
        .values({ userId, topic, status: "generating", type })
        .returning();

    await executeGeneration(roadmapRow.id, topic, userId);
    return roadmapRow.id;
}

export async function retryRoadmap(userId: string, roadmapId: string): Promise<string> {
    const [existing] = await db
        .select()
        .from(roadmap)
        .where(eq(roadmap.id, roadmapId));
        
    if (!existing) {
        throw new AppError("Roadmap not found", 404, "NOT_FOUND");
    }
    if (existing.userId !== userId) {
        throw new AppError("You do not have access to this roadmap", 403, "FORBIDDEN");
    }
    if (existing.status !== "failed") {
        throw new AppError("Only failed roadmaps can be retried", 400, "INVALID_STATE");
    }
    if (!existing.topic) {
        throw new AppError("Roadmap missing topic to retry", 400, "INVALID_STATE");
    }

    await db.update(roadmap)
        .set({ status: "generating", updatedAt: new Date() })
        .where(eq(roadmap.id, roadmapId));

    await executeGeneration(roadmapId, existing.topic);
    return roadmapId;
}
