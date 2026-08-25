import { db } from "../../../db/client.js";
import { milestones, progressEnum } from "../../../db/schema/roadmap/milestones.js";
import { conceptProbes } from "../../../db/schema/syncProbe/conceptProbes.js";
import { roadmap } from "../../../db/schema/roadmap/roadmap.js";
import { eq, and, desc, inArray, isNotNull } from "drizzle-orm";

interface ConceptMastery {
    id: string; // milestone id
    name: string; // milestone title
    mastery: number;
}

export async function getConceptMastery(userId: string): Promise<ConceptMastery[]> {
    // 1. Get the user's active/completed milestones from their roadmaps
    const userRoadmaps = await db.select({ id: roadmap.id })
        .from(roadmap)
        .where(eq(roadmap.userId, userId));
    
    if (userRoadmaps.length === 0) return [];

    const roadmapIds = userRoadmaps.map(r => r.id);

    const userMilestones = await db.select()
        .from(milestones)
        .where(
            and(
                inArray(milestones.roadmapId, roadmapIds),
                inArray(milestones.progress, ["inProgress", "completed"])
            )
        );

    if (userMilestones.length === 0) return [];

    const milestoneIds = userMilestones.map(m => m.id);

    // 2. Get the concept probes for these milestones
    const probes = await db.select()
        .from(conceptProbes)
        .where(
            and(
                eq(conceptProbes.userId, userId),
                inArray(conceptProbes.milestoneId, milestoneIds),
                isNotNull(conceptProbes.assessment)
            )
        )
        .orderBy(desc(conceptProbes.createdAt)); // Get latest first

    // 3. Calculate mastery for each milestone based on its probes
    const concepts: ConceptMastery[] = userMilestones.map(milestone => {
        const milestoneProbes = probes.filter(p => p.milestoneId === milestone.id);
        
        let mastery = 100; // default to 100 if no probes, or maybe 0? Let's say if they are inProgress/completed, base is 50.
        // Actually, if they haven't been probed, they are 100% since we assume they understand until proven otherwise, or we just skip ones without probes?
        // Let's only return milestones that have been probed, or return all with a calculated score.
        // If we use the latest probe assessment:
        if (milestoneProbes.length > 0) {
            const latestAssessment = milestoneProbes[0].assessment;
            if (latestAssessment === 'solid') mastery = 100;
            else if (latestAssessment === 'partial') mastery = 50;
            else if (latestAssessment === 'weak') mastery = 25;
        } else {
            // No probes yet. 
            mastery = 80; // Arbitrary starting point or exclude? Let's set to 80.
        }

        return {
            id: milestone.id,
            name: milestone.title,
            mastery
        };
    });

    // Optionally, return only concepts that actually have an assessment, or sort by lowest mastery first.
    // Dashboard usually shows top 3 or all? Let's just return all, sorted by mastery ascending (lowest first, so warnings trigger).
    return concepts.sort((a, b) => a.mastery - b.mastery).slice(0, 5); // Return top 5 most urgent
}
