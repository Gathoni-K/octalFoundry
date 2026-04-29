import { pgTable, pgEnum, uuid, text, json, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { tracks } from "./tracks.js";

export const capstoneStatusEnum = pgEnum('capstone_status', ["in_progress", "submitted", "frozen", "completed"]);

export const capstones = pgTable("capstones", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull(),
    track_id: uuid("track_id").notNull(),
    status: capstoneStatusEnum("status").notNull().default("in_progress"),
    github_repo_url: text("github_repo_url"),          // nullable — not submitted yet
    scan_result: json("scan_result"),                   // nullable — only after GitHub scan
    submitted_at: timestamp("submitted_at", { mode: 'string' }),  // nullable — not submitted yet
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
    }, (table) => [
    foreignKey({
        columns: [table.user_id],
        foreignColumns: [users.id],
        name: "capstones_users_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
    columns: [table.track_id],
    foreignColumns: [tracks.id],
    name: "capstones_tracks_id_fkey",
  }).onDelete("restrict"),   // don't delete a track with active capstones
]);