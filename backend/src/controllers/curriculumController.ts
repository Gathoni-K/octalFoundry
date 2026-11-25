import { Response, NextFunction } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { timetables } from "../db/schema/ocrGenerator/timetable.js";
import { units } from "../db/schema/ocrGenerator/units.js";
import { timetableSessions } from "../db/schema/ocrGenerator/timetableSessions.js";
import { industryRecommendationCache } from "../db/schema/curriculum/industryRecommendationCache.js";
import { mapUnitsToIndustry } from "../features/ai/curriculumMapping/mapUnitsToIndustry.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError } from "../middleware/errorHandler.js";
import { eq, and, ne, desc, or, sql } from "drizzle-orm";

const industryRecommendationsRequestSchema = z.object({
    units: z.array(z.string().min(1)).optional(),
    forceRefresh: z.boolean().optional().default(false),
}).strict();

export async function getCurrentUnitsHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;

    try {
        const [latestTimetable] = await db
            .select({
                id: timetables.id,
                academicTerm: timetables.academicTerm,
                status: timetables.status,
                createdAt: timetables.createdAt,
            })
            .from(timetables)
            .where(and(eq(timetables.userId, userId), ne(timetables.status, "failed")))
            .orderBy(desc(timetables.createdAt))
            .limit(1);

        if (!latestTimetable) {
            const allUserUnits = await db
                .select({
                    id: units.id,
                    name: units.name,
                    code: units.code,
                    color: units.color,
                    academicTerm: units.academicTerm,
                })
                .from(units)
                .where(eq(units.userId, userId));

            res.status(200).json({
                timetableId: null,
                academicTerm: allUserUnits[0]?.academicTerm ?? null,
                units: allUserUnits,
            });
            return;
        }

        const linkedUnits = await db
            .select({
                id: units.id,
                name: units.name,
                code: units.code,
                color: units.color,
                academicTerm: units.academicTerm,
            })
            .from(units)
            .leftJoin(timetableSessions, eq(timetableSessions.unitId, units.id))
            .where(
                and(
                    eq(units.userId, userId),
                    or(
                        eq(units.timetableId, latestTimetable.id),
                        eq(timetableSessions.timetableId, latestTimetable.id)
                    )
                )
            )
            .groupBy(units.id);

        const finalUnits = linkedUnits.length > 0
            ? linkedUnits
            : await db
                .select({
                    id: units.id,
                    name: units.name,
                    code: units.code,
                    color: units.color,
                    academicTerm: units.academicTerm,
                })
                .from(units)
                .where(eq(units.userId, userId));

        res.status(200).json({
            timetableId: latestTimetable.id,
            academicTerm: latestTimetable.academicTerm ?? "Current Term",
            units: finalUnits,
        });
    } catch (err) {
        next(err);
    }
}

export async function getIndustryRecommendationsHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = industryRecommendationsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;
    const forceRefresh = parsed.data.forceRefresh ?? false;
    let unitNames = parsed.data.units ?? [];

    try {
        if (unitNames.length === 0) {
            // Fetch units from latest timetable
            const [latestTimetable] = await db
                .select({ id: timetables.id })
                .from(timetables)
                .where(and(eq(timetables.userId, userId), ne(timetables.status, "failed")))
                .orderBy(desc(timetables.createdAt))
                .limit(1);

            if (latestTimetable) {
                const timetableUnits = await db
                    .select({ name: units.name })
                    .from(units)
                    .leftJoin(timetableSessions, eq(timetableSessions.unitId, units.id))
                    .where(
                        and(
                            eq(units.userId, userId),
                            or(
                                eq(units.timetableId, latestTimetable.id),
                                eq(timetableSessions.timetableId, latestTimetable.id)
                            )
                        )
                    )
                    .groupBy(units.id);

                unitNames = timetableUnits.map((u) => u.name);
            }

            if (unitNames.length === 0) {
                const allUserUnits = await db
                    .select({ name: units.name })
                    .from(units)
                    .where(eq(units.userId, userId));
                unitNames = allUserUnits.map((u) => u.name);
            }
        }

        if (unitNames.length === 0) {
            next(new ValidationError("No units provided or found for this student. Upload a timetable or provide units."));
            return;
        }

        // Build cache key
        const unitSignature = [...unitNames].sort().join(",");

        // Check cache unless forceRefresh
        if (!forceRefresh) {
            const [cacheRow] = await db
                .select()
                .from(industryRecommendationCache)
                .where(
                    and(
                        eq(industryRecommendationCache.userId, userId),
                        eq(industryRecommendationCache.unitSignature, unitSignature)
                    )
                );

            if (cacheRow) {
                res.status(200).json(cacheRow.recommendations);
                return;
            }
        }

        // Call AI
        const recommendations = await mapUnitsToIndustry(unitNames, userId);

        // Upsert into cache
        await db
            .insert(industryRecommendationCache)
            .values({
                userId,
                unitSignature,
                recommendations: recommendations as any,
            })
            .onConflictDoUpdate({
                target: [industryRecommendationCache.userId, industryRecommendationCache.unitSignature],
                set: {
                    recommendations: recommendations as any,
                    updatedAt: sql`now()`,
                },
            });

        res.status(200).json(recommendations);
    } catch (err) {
        next(err);
    }
}
