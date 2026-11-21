import { pgTable, pgEnum, pgPolicy, text, uuid, timestamp, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { milestones } from "../roadmap/milestones.js";

export const probeAssessmentEnum = pgEnum("probe_assessment", ["solid", "partial", "weak"]);

export const conceptProbes = pgTable("concept_probes", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    milestoneId: uuid("milestone_id").notNull().references(() => milestones.id, { onDelete: "restrict" }),
    question: text("question").notNull(),
    response: text("response"),
    assessment: probeAssessmentEnum("assessment"),
    remark: text("remark"),
    misconception: text("misconception"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
}, (t) => [
    index("idx_concept_probes_user_id").on(t.userId),
    index("idx_concept_probes_milestone_id").on(t.milestoneId),
    index("idx_concept_probes_user_created").on(t.userId, t.createdAt),
    pgPolicy("users can view their own probes", {
        for: "select",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();
