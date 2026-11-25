import { pgTable, uuid, text, timestamp, index } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const userActivityLogs = pgTable(
    "user_activity_logs",
    {
        id: uuid().primaryKey().defaultRandom().notNull(),
        userId: uuid("user_id")
            .references(() => users.id, { onDelete: "cascade" })
            .notNull(),
        action: text("action").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [
        index("idx_user_activity_logs_user_created").on(t.userId, t.createdAt),
        index("idx_user_activity_logs_created").on(t.createdAt),
    ]
);

