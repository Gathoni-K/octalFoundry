import { db } from '../db/client.js';
import { session_metrics } from '../db/schema/index.js';

export const createSessionMetrics = async (data: typeof session_metrics.$inferInsert) => {
    const result = await db.insert(session_metrics)
        .values(data)
        .returning();

    return result[0];
};
