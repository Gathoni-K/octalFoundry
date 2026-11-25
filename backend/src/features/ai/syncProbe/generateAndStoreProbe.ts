import { db } from "../../../db/client.js";
import { conceptProbes } from "../../../db/schema/syncProbe/conceptProbes.js";
import { milestones } from "../../../db/schema/roadmap/milestones.js";
import { getTodaysSyncContent } from "../syncSprint/getTodaysSyncContent.js";
import { generateProbingQuestion } from "./generateProbingQuestion.js";
import { eq } from "drizzle-orm";

export async function generateAndStoreProbe(userId: string) {
    const syncContents = await getTodaysSyncContent(userId);
    const midweekContents = syncContents.filter(c => c.window === "midweek");

    if (midweekContents.length === 0) {
        return [];
    }

    const insertedProbes = [];

    for (const content of midweekContents) {
        const milestoneId = content.milestone.id;

        const milestoneRows = await db
            .select({ description: milestones.description, title: milestones.title })
            .from(milestones)
            .where(eq(milestones.id, milestoneId));

        if (milestoneRows.length === 0) continue;

        const { description, title } = milestoneRows[0];

        const { question } = await generateProbingQuestion({
            milestoneTitle: title,
            milestoneDescription: description,
            contextChunks: content.contextChunks,
            misconception: content.misconception,
            userId,
        });

        const [inserted] = await db.insert(conceptProbes).values({
            userId,
            milestoneId,
            question,
            misconception: content.misconception ?? null,
        }).returning();

        insertedProbes.push({
            ...inserted,
            milestoneTitle: title,
            misconception: inserted.misconception ?? content.misconception ?? null,
        });
    }

    return insertedProbes;
}
