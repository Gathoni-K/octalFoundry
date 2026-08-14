import { pgTable, pgPolicy, uuid, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "../users.js";
import { roadmap } from "./roadmap.js";
import { milestones } from "./milestones.js";

export const checkpointSourceEnum = pgEnum("checkpoint_source", ["algorithm", "student"]);

export const paceCheckpoints = pgTable("pace_checkpoints", {
    id: uuid().primaryKey().defaultRandom(),
    roadmapId: uuid("roadmap_id").notNull().references(() => roadmap.id, { onDelete: "cascade" }),
    checkpointMilestoneId: uuid("checkpoint_milestone_id").notNull().references(() => milestones.id, { onDelete: "restrict" }),
    source: checkpointSourceEnum("source").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
    pgPolicy("users can view their own pace checkpoints", {
        for: "select", to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = ${t.roadmapId} AND roadmap.user_id = auth.uid())`,
    }),
    pgPolicy("users can insert their own pace checkpoints", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`source = 'student' AND EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = ${t.roadmapId} AND roadmap.user_id = auth.uid())`,
    }),
]).enableRLS();