import { eq, and } from "drizzle-orm";
import { db } from "../db/client.js";
import { debt_log } from "../db/schema/index.js";
import { freezeCapstone, unfreezeCapstone } from "./capstone.services.js";

export const processSkippedSession = async (user_id: string, session_id: string, is_holiday_mode: boolean) => {
    if (!is_holiday_mode) return null;

    let [activeLog] = await db.select().from(debt_log)
        .where(and(eq(debt_log.user_id, user_id), eq(debt_log.status, "accumulating")));

    if (!activeLog) {
        [activeLog] = await db.insert(debt_log).values({
            user_id,
            holiday_mode_active: true,
            consecutive_skip_count: 0,
            session_ids: []
        }).returning();
    }

    const updatedSessionIds = [...(activeLog.session_ids as string[]), session_id];
    const newCount = activeLog.consecutive_skip_count + 1;

    let updateData: Partial<typeof debt_log.$inferInsert> = {
        consecutive_skip_count: newCount,
        session_ids: updatedSessionIds
    };

    if (newCount === 3) {
        updateData.status = "penalty_triggered";
        updateData.triggered_penalty_at = new Date().toISOString();
    }

    const [updatedLog] = await db.update(debt_log)
        .set(updateData)
        .where(eq(debt_log.id, activeLog.id))
        .returning();

    if (newCount === 3) {
        await freezeCapstone(user_id, updatedLog.id, "3 consecutive skipped foundry sprints during holiday mode");
    }

    return updatedLog;
};

export const processCompletedSession = async (user_id: string, session_id: string) => {
    const [penaltyLog] = await db.select().from(debt_log)
        .where(and(eq(debt_log.user_id, user_id), eq(debt_log.status, "penalty_triggered")));

    if (penaltyLog) {
        const [resolvedLog] = await db.update(debt_log)
            .set({
                status: "resolved",
                penalty_resolved_at: new Date().toISOString()
            })
            .where(eq(debt_log.id, penaltyLog.id))
            .returning();
            
        await unfreezeCapstone(user_id, session_id);
        return resolvedLog;
    }

    const [activeLog] = await db.select().from(debt_log)
        .where(and(eq(debt_log.user_id, user_id), eq(debt_log.status, "accumulating")));

    if (activeLog && activeLog.consecutive_skip_count > 0) {
        const [resetLog] = await db.update(debt_log)
            .set({ consecutive_skip_count: 0, session_ids: [] })
            .where(eq(debt_log.id, activeLog.id))
            .returning();
        return resetLog;
    }

    return null;
};
