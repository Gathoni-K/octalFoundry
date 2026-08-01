import { db } from "../../db/client.js";
import { academicTerms } from "../../db/schema/index.js";
import { and, lte, gte } from "drizzle-orm";
import { sql } from "drizzle-orm";

export type CalendarMode = "school" | "holiday";

export async function getCurrentCalendarMode(): Promise<CalendarMode> {
    const [current] = await db
        .select({ termType: academicTerms.termType })
        .from(academicTerms)
        .where(
        and(
            lte(academicTerms.startDate, sql`current_date`),
            gte(academicTerms.endDate, sql`current_date`)
        )
        )
        .limit(1);

    return current?.termType ?? "holiday"; 
}