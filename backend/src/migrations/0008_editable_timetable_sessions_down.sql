-- Rollback: 0008_editable_timetable_sessions_down.sql
-- Description: Reverts only objects created in 0008_editable_timetable_sessions.sql.
-- Leaves all existing tables (timetables, timetable_entries, users, etc.) intact.

DROP FUNCTION IF EXISTS public.confirm_sessions(UUID[]);
DROP FUNCTION IF EXISTS public.revert_session(UUID);
DROP FUNCTION IF EXISTS public.add_extra_session(UUID, DATE, JSONB);
DROP FUNCTION IF EXISTS public.cancel_occurrence(UUID, DATE);
DROP FUNCTION IF EXISTS public.apply_session_change(UUID, TEXT, JSONB, DATE);
DROP FUNCTION IF EXISTS public.get_schedule(DATE, DATE);
DROP FUNCTION IF EXISTS public._internal_log_session_history(UUID, UUID, JSONB);
DROP FUNCTION IF EXISTS public._internal_log_session_change(UUID, UUID, TEXT, TEXT, TEXT, TEXT);

DROP TRIGGER IF EXISTS trg_timetable_sessions_immutable_original_values ON public.timetable_sessions;
DROP FUNCTION IF EXISTS public.check_original_values_immutable();

DROP TABLE IF EXISTS public.session_history CASCADE;
DROP TABLE IF EXISTS public.correction_logs CASCADE;
DROP TABLE IF EXISTS public.session_overrides CASCADE;
DROP TABLE IF EXISTS public.timetable_sessions CASCADE;
DROP TABLE IF EXISTS public.units CASCADE;

DROP TYPE IF EXISTS session_override_type;
DROP TYPE IF EXISTS session_source;
DROP TYPE IF EXISTS session_review_status;
DROP TYPE IF EXISTS session_category;

