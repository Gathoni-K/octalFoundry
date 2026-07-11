import { pgTable, pgPolicy, uuid, unique } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { milestones } from "./milestones.js";
import { authenticatedRole } from "../users.js";

export const milestoneDependencies = pgTable("milestone_dependencies", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    milestoneId: uuid("milestone_id").notNull().references(() => milestones.id, { onDelete: "cascade" }),
    dependsOnMilestoneId: uuid("depends_on_milestone_id").notNull().references(() => milestones.id, { onDelete: "cascade" }),
}, (t) => [
    unique().on(t.milestoneId, t.dependsOnMilestoneId),
    pgPolicy("users can view their own milestone dependencies", {
        for: "select",
        to: authenticatedRole,
        using: sql`EXISTS (
            SELECT 1 FROM milestones
            JOIN roadmap ON roadmap.id = milestones.roadmap_id
            WHERE milestones.id = ${t.milestoneId} AND roadmap.user_id = auth.uid()
        )`,
    }),
    pgPolicy("users can insert their own milestone dependencies", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`EXISTS (
            SELECT 1 FROM milestones
            JOIN roadmap ON roadmap.id = milestones.roadmap_id
            WHERE milestones.id = ${t.milestoneId} AND roadmap.user_id = auth.uid()
        )`,
    }),
    pgPolicy("users can delete their own milestone dependencies", {
        for: "delete",
        to: authenticatedRole,
        using: sql`EXISTS (
            SELECT 1 FROM milestones
            JOIN roadmap ON roadmap.id = milestones.roadmap_id
            WHERE milestones.id = ${t.milestoneId} AND roadmap.user_id = auth.uid()
        )`,
    }),
]).enableRLS();