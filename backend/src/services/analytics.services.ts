import { db } from "../db/client.js";
import { submissions } from "../db/schema/conceptDiagnosis/submission.js";
import { problemAttempts } from "../db/schema/conceptDiagnosis/problemAttempts.js";
import { milestones } from "../db/schema/roadmap/milestones.js";
import { roadmap } from "../db/schema/roadmap/roadmap.js";
import { eq, and, gte, inArray } from "drizzle-orm";

export type GridCell = 0 | 1;

export interface AnalyticsSummary {
    streakDays: number;
    grid: GridCell[][];
    mastery: {
        totalMilestones: number;
        completed: number;
        inProgress: number;
        notStarted: number;
        completionPercent: number;
    };
}

function toDateKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export async function getAnalyticsSummary(userId: string): Promise<AnalyticsSummary> {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 89);
    ninetyDaysAgo.setHours(0, 0, 0, 0);

    const rawSubmissions = await db
        .select({ createdAt: submissions.createdAt })
        .from(submissions)
        .innerJoin(problemAttempts, eq(submissions.problemAttemptId, problemAttempts.id))
        .where(
            and(
                eq(problemAttempts.userId, userId),
                gte(submissions.createdAt, ninetyDaysAgo)
            )
        );

    const activeDays = new Set<string>(
        rawSubmissions.map((s) => toDateKey(new Date(s.createdAt)))
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const COLS = 13;
    const ROWS = 7;
    const grid: GridCell[][] = Array.from({ length: ROWS }, () =>
        Array(COLS).fill(0) as GridCell[]
    );

    for (let col = COLS - 1; col >= 0; col--) {
        for (let row = ROWS - 1; row >= 0; row--) {
            const daysAgo = (COLS - 1 - col) * ROWS + (ROWS - 1 - row);
            const cellDate = new Date(today);
            cellDate.setDate(today.getDate() - daysAgo);
            const key = toDateKey(cellDate);
            grid[row][col] = activeDays.has(key) ? 1 : 0;
        }
    }

    let streakDays = 0;
    const cursor = new Date(today);
    while (true) {
        const key = toDateKey(cursor);
        if (!activeDays.has(key)) break;
        streakDays++;
        cursor.setDate(cursor.getDate() - 1);
    }

    const userRoadmaps = await db
        .select({ id: roadmap.id })
        .from(roadmap)
        .where(and(eq(roadmap.userId, userId), eq(roadmap.status, "active")));

    const roadmapIds = userRoadmaps.map((r) => r.id);

    let completed = 0;
    let inProgress = 0;
    let notStarted = 0;

    if (roadmapIds.length > 0) {
        const allMilestones = await db
            .select({ progress: milestones.progress })
            .from(milestones)
            .where(inArray(milestones.roadmapId, roadmapIds));

        for (const m of allMilestones) {
            if (m.progress === "completed") completed++;
            else if (m.progress === "inProgress") inProgress++;
            else notStarted++;
        }
    }

    const totalMilestones = completed + inProgress + notStarted;
    const completionPercent =
        totalMilestones > 0 ? Math.round((completed / totalMilestones) * 100) : 0;

    return {
        streakDays,
        grid,
        mastery: { totalMilestones, completed, inProgress, notStarted, completionPercent },
    };
}
