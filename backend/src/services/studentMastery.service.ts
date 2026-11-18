import { db } from "../db/client.js";
import { studentMisconceptions } from "../db/schema/index.js";
import { milestones } from "../db/schema/roadmap/milestones.js";
import { eq, and, desc } from "drizzle-orm";

export interface StudentWeaknessItem {
    id: string;
    milestoneId: string;
    milestoneTitle: string;
    misconception: string;
    frequency: number;
    lastObservedAt: Date | string;
}

export async function getStudentWeaknesses(userId: string): Promise<StudentWeaknessItem[]> {
    const rows = await db
        .select({
            id: studentMisconceptions.id,
            milestoneId: studentMisconceptions.milestoneId,
            milestoneTitle: milestones.title,
            misconception: studentMisconceptions.misconception,
            frequency: studentMisconceptions.frequency,
            lastObservedAt: studentMisconceptions.lastObservedAt,
        })
        .from(studentMisconceptions)
        .innerJoin(milestones, eq(studentMisconceptions.milestoneId, milestones.id))
        .where(
            and(
                eq(studentMisconceptions.userId, userId),
                eq(studentMisconceptions.status, "active")
            )
        )
        .orderBy(desc(studentMisconceptions.frequency), desc(studentMisconceptions.lastObservedAt));

    return rows;
}

