import { db } from "../../../db/client.js";
import { roadmap } from "../../../db/schema/roadmap/roadmap.js";
import { eq, and } from "drizzle-orm";
import { classifyFrontierMilestones } from "../roadmap/classifyFrontierMilestones.js";
import { FrontierMilestone } from "../roadmap/getFrontierEligibleMilestones.js";
import { getStudentWeaknesses } from "../../../services/studentMastery.service.js";
import { retrieveRelevantContext } from "../../../services/rag.service.js";

export interface SyncContentResult {
    roadmapId: string;
    roadmapTopic: string | null;
    window: "midweek" | "weekend";
    listSource: "new" | "struggling";
    milestone: FrontierMilestone;
    contextChunks?: string[];
    misconception?: string;
}

export async function getTodaysSyncContent(
    userId: string,
    targetDate: Date = new Date()
): Promise<SyncContentResult[]> {
    const activeRoadmaps = await db
        .select({ id: roadmap.id, topic: roadmap.topic })
        .from(roadmap)
        .where(
            and(
                eq(roadmap.userId, userId),
                eq(roadmap.status, "active"),
                eq(roadmap.type, "academic")
            )
        );

    const dayOfWeek = targetDate.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // Sunday or Saturday
    const window = isWeekend ? "weekend" : "midweek";

    const results: SyncContentResult[] = [];
    const userWeaknesses = await getStudentWeaknesses(userId).catch(() => []);

    for (const r of activeRoadmaps) {
        const classified = await classifyFrontierMilestones(r.id, userId);
        
        let selectedMilestone: FrontierMilestone | null = null;
        let selectedSource: "new" | "struggling" | null = null;

        // Sort both lists by order ascending to guarantee picking the earliest prereq (first)
        const sortedNew = [...classified.newMilestones].sort((a, b) => a.order - b.order);
        const sortedStruggling = [...classified.strugglingMilestones].sort((a, b) => a.order - b.order);

        if (window === "midweek") {
            // Midweek expects new. If empty, we do NOT fall back to struggling (low friction check-in)
            if (sortedNew.length > 0) {
                selectedMilestone = sortedNew[0];
                selectedSource = "new";
            }
        } else {
            // Weekend expects struggling. If empty, fall back to new.
            if (sortedStruggling.length > 0) {
                selectedMilestone = sortedStruggling[0];
                selectedSource = "struggling";
            } else if (sortedNew.length > 0) {
                selectedMilestone = sortedNew[0];
                selectedSource = "new";
            }
        }

        if (selectedMilestone && selectedSource) {
            let contextChunks: string[] | undefined;
            let misconception: string | undefined;

            const milestoneWeakness = userWeaknesses.find((w) => w.milestoneId === selectedMilestone.id);
            if (milestoneWeakness) {
                misconception = milestoneWeakness.misconception;
                const chunks = await retrieveRelevantContext(userId, milestoneWeakness.misconception, 3).catch(() => []);
                if (chunks.length > 0) {
                    contextChunks = chunks;
                }
            }

            results.push({
                roadmapId: r.id,
                roadmapTopic: r.topic,
                window,
                listSource: selectedSource,
                milestone: selectedMilestone,
                ...(contextChunks && contextChunks.length > 0 ? { contextChunks } : {}),
                ...(misconception ? { misconception } : {}),
            });
        }
    }

    return results;
}
