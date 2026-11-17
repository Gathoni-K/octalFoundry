-- Optional Migration: 0009_optional_timetable_entries_indexes.sql
-- Description: Adds performance indexes to legacy timetable_entries table to speed up joins and daily lookups.
-- Status: PENDING EXPLICIT USER APPROVAL. Do NOT run without approval.

CREATE INDEX IF NOT EXISTS idx_timetable_entries_timetable_id ON public.timetable_entries(timetable_id);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_day_of_week ON public.timetable_entries(day_of_week);
CREATE INDEX IF NOT EXISTS idx_timetable_entries_roadmap_id ON public.timetable_entries(roadmap_id) WHERE roadmap_id IS NOT NULL;

