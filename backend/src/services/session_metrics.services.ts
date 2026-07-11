import { db } from "../db/client.js";
import { session_metrics } from "../db/schema/index.js";

export const createSessionMetrics = async (data: typeof session_metrics.$inferInsert) => {
    const independentResolutions = data.resolved_independently ? 1 : 0;
    const hints = data.hints_given_count || 1; 
    const avgHints = Math.max(hints, 1);
    
    let coachability_index = (independentResolutions / 1) * (1 / avgHints) * 100;
    if (coachability_index > 100) coachability_index = 100;
    
    data.coachability_index = coachability_index.toFixed(2);
    
    const [newMetrics] = await db.insert(session_metrics).values(data).returning();
    return newMetrics;
};
