import { pgTable, uuid, text, boolean, timestamp, json, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { tracks } from "./tracks.js";

export const badges = pgTable("badges", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull(),
    track_id: uuid("track_id").notNull(),
    skills_mastered: text("skills_mastered").array().notNull(),
    github_repo_url: text("github_repo_url").notNull(),
    github_scan_passed: boolean("github_scan_passed").notNull().default(false),
    github_scan_metadata: json("github_scan_metadata"),
    verification_hash: text("verification_hash").notNull(),
    issued_at: timestamp("issued_at", { mode: 'string' }).defaultNow().notNull(),
    }, (table) => [
    foreignKey({
        columns: [table.user_id],
        foreignColumns: [users.id],
        name: "badges_users_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
        columns: [table.track_id],
        foreignColumns: [tracks.id],
        name: "badges_tracks_id_fkey",
    }).onDelete("restrict"),
]);