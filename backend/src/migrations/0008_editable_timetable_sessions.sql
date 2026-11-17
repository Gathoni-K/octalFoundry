-- Migration: 0008_editable_timetable_sessions.sql
-- Description: Add units, timetable_sessions, session_overrides, correction_logs, session_history,
--              hardened RLS policies, get_schedule function, and atomic timetable management RPCs.
-- Additive only: does not drop, alter, or mutate any existing tables.

--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_category') THEN
    CREATE TYPE session_category AS ENUM ('lecture', 'tutorial', 'lab', 'seminar', 'other');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_review_status') THEN
    CREATE TYPE session_review_status AS ENUM ('needs_review', 'confirmed', 'edited');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_source') THEN
    CREATE TYPE session_source AS ENUM ('ai', 'manual');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_override_type') THEN
    CREATE TYPE session_override_type AS ENUM ('moved', 'venue_changed', 'cancelled', 'extra');
  END IF;
END $$;

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS public.units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  code TEXT,
  name TEXT NOT NULL,
  color TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT units_user_name_unique UNIQUE (user_id, name)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS public.timetable_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  timetable_id UUID REFERENCES public.timetables(id) ON DELETE SET NULL,
  legacy_entry_id UUID UNIQUE REFERENCES public.timetable_entries(id) ON DELETE SET NULL,
  roadmap_id UUID REFERENCES public.roadmap(id) ON DELETE SET NULL,
  day_of_week public.day_of_week NOT NULL,
  start_time TIME WITHOUT TIME ZONE NOT NULL,
  end_time TIME WITHOUT TIME ZONE NOT NULL,
  venue TEXT,
  instructor TEXT,
  category session_category NOT NULL DEFAULT 'other',
  field_confidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  review_status session_review_status NOT NULL DEFAULT 'needs_review',
  source session_source NOT NULL DEFAULT 'ai',
  original_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  user_edited BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT timetable_sessions_time_check CHECK (end_time > start_time)
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS public.session_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.timetable_sessions(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.units(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  applies_on DATE NOT NULL,
  type session_override_type NOT NULL,
  new_date DATE,
  new_start_time TIME WITHOUT TIME ZONE,
  new_end_time TIME WITHOUT TIME ZONE,
  new_venue TEXT,
  note TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT session_overrides_session_date_unique UNIQUE (session_id, applies_on),
  CONSTRAINT session_overrides_extra_check CHECK (
    (type = 'extra' AND unit_id IS NOT NULL) OR
    (type != 'extra' AND session_id IS NOT NULL)
  ),
  CONSTRAINT session_overrides_time_check CHECK (
    new_start_time IS NULL OR new_end_time IS NULL OR new_end_time > new_start_time
  )
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS public.correction_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.timetable_sessions(id) ON DELETE CASCADE,
  field TEXT NOT NULL,
  original_value TEXT,
  corrected_value TEXT,
  ai_confidence TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now()
);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS public.session_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.timetable_sessions(id) ON DELETE CASCADE,
  changed_fields JSONB NOT NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now()
);

--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_units_user_id ON public.units(user_id);
CREATE INDEX IF NOT EXISTS idx_timetable_sessions_user_id ON public.timetable_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_timetable_sessions_unit_id ON public.timetable_sessions(unit_id);
CREATE INDEX IF NOT EXISTS idx_timetable_sessions_active ON public.timetable_sessions(user_id, day_of_week) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_session_overrides_user_applies ON public.session_overrides(user_id, applies_on);
CREATE INDEX IF NOT EXISTS idx_session_overrides_new_date ON public.session_overrides(user_id, new_date) WHERE new_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_session_overrides_session_id ON public.session_overrides(session_id);
CREATE INDEX IF NOT EXISTS idx_correction_logs_session ON public.correction_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_session_history_session ON public.session_history(session_id);

--> statement-breakpoint
-- Trigger to block updates to original_values
CREATE OR REPLACE FUNCTION public.check_original_values_immutable()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.original_values IS DISTINCT FROM OLD.original_values THEN
    RAISE EXCEPTION 'original_values is immutable and cannot be modified';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_timetable_sessions_immutable_original_values ON public.timetable_sessions;
CREATE TRIGGER trg_timetable_sessions_immutable_original_values
BEFORE UPDATE ON public.timetable_sessions
FOR EACH ROW
EXECUTE FUNCTION public.check_original_values_immutable();

--> statement-breakpoint
-- Enable Row Level Security
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.correction_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_history ENABLE ROW LEVEL SECURITY;

-- units policies
CREATE POLICY "users can view own units" ON public.units
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "users can insert own units" ON public.units
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "users can update own units" ON public.units
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "users can delete own units" ON public.units
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- timetable_sessions policies with foreign-key user validation
CREATE POLICY "users can view own timetable_sessions" ON public.timetable_sessions
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "users can insert own timetable_sessions" ON public.timetable_sessions
  FOR INSERT TO authenticated WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (SELECT 1 FROM public.units u WHERE u.id = timetable_sessions.unit_id AND u.user_id = auth.uid())
  );
CREATE POLICY "users can update own timetable_sessions" ON public.timetable_sessions
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (SELECT 1 FROM public.units u WHERE u.id = timetable_sessions.unit_id AND u.user_id = auth.uid())
  );
CREATE POLICY "users can delete own timetable_sessions" ON public.timetable_sessions
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- session_overrides policies with foreign-key user validation
CREATE POLICY "users can view own session_overrides" ON public.session_overrides
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "users can insert own session_overrides" ON public.session_overrides
  FOR INSERT TO authenticated WITH CHECK (
    user_id = auth.uid() AND
    (session_id IS NULL OR EXISTS (SELECT 1 FROM public.timetable_sessions s WHERE s.id = session_overrides.session_id AND s.user_id = auth.uid())) AND
    (unit_id IS NULL OR EXISTS (SELECT 1 FROM public.units u WHERE u.id = session_overrides.unit_id AND u.user_id = auth.uid()))
  );
CREATE POLICY "users can update own session_overrides" ON public.session_overrides
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (
    user_id = auth.uid() AND
    (session_id IS NULL OR EXISTS (SELECT 1 FROM public.timetable_sessions s WHERE s.id = session_overrides.session_id AND s.user_id = auth.uid())) AND
    (unit_id IS NULL OR EXISTS (SELECT 1 FROM public.units u WHERE u.id = session_overrides.unit_id AND u.user_id = auth.uid()))
  );
CREATE POLICY "users can delete own session_overrides" ON public.session_overrides
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- correction_logs & session_history: users have SELECT only
CREATE POLICY "users can view own correction_logs" ON public.correction_logs
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "users can view own session_history" ON public.session_history
  FOR SELECT TO authenticated USING (user_id = auth.uid());

--> statement-breakpoint
-- Internal logging helpers (SECURITY DEFINER with strict search_path)
CREATE OR REPLACE FUNCTION public._internal_log_session_change(
  p_user_id UUID,
  p_session_id UUID,
  p_field TEXT,
  p_orig TEXT,
  p_corr TEXT,
  p_conf TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.correction_logs (user_id, session_id, field, original_value, corrected_value, ai_confidence)
  VALUES (p_user_id, p_session_id, p_field, p_orig, p_corr, p_conf);
END;
$$;

CREATE OR REPLACE FUNCTION public._internal_log_session_history(
  p_user_id UUID,
  p_session_id UUID,
  p_diff JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.session_history (user_id, session_id, changed_fields)
  VALUES (p_user_id, p_session_id, p_diff);
END;
$$;

--> statement-breakpoint
-- get_schedule function (SECURITY INVOKER, auth.uid(), extract(isodow))
CREATE OR REPLACE FUNCTION public.get_schedule(
  p_from_date DATE,
  p_to_date DATE
)
RETURNS TABLE (
  occurrence_date DATE,
  session_id UUID,
  unit_id UUID,
  unit_name TEXT,
  unit_code TEXT,
  category session_category,
  start_time TIME WITHOUT TIME ZONE,
  end_time TIME WITHOUT TIME ZONE,
  venue TEXT,
  instructor TEXT,
  is_moved BOOLEAN,
  is_cancelled BOOLEAN,
  is_venue_changed BOOLEAN,
  is_extra BOOLEAN,
  original_day public.day_of_week,
  original_start_time TIME WITHOUT TIME ZONE,
  original_venue TEXT,
  note TEXT,
  user_edited BOOLEAN
)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  WITH calendar_dates AS (
    SELECT d::DATE as dt
    FROM generate_series(p_from_date, p_to_date, '1 day'::interval) d
  ),
  recurring_slots AS (
    SELECT 
      cd.dt,
      s.id as s_id,
      s.unit_id as u_id,
      u.name as u_name,
      u.code as u_code,
      s.category as s_category,
      s.start_time as s_start_time,
      s.end_time as s_end_time,
      s.venue as s_venue,
      s.instructor as s_instructor,
      s.day_of_week as s_day_of_week,
      s.user_edited as s_user_edited
    FROM calendar_dates cd
    JOIN public.timetable_sessions s ON s.user_id = v_user_id AND s.is_active = true AND s.review_status != 'needs_review'
    JOIN public.units u ON u.id = s.unit_id
    WHERE s.day_of_week = (
      CASE EXTRACT(ISODOW FROM cd.dt)
        WHEN 1 THEN 'monday'::public.day_of_week
        WHEN 2 THEN 'tuesday'::public.day_of_week
        WHEN 3 THEN 'wednesday'::public.day_of_week
        WHEN 4 THEN 'thursday'::public.day_of_week
        WHEN 5 THEN 'friday'::public.day_of_week
        WHEN 6 THEN 'saturday'::public.day_of_week
        WHEN 7 THEN 'sunday'::public.day_of_week
      END
    )
  ),
  overrides_in_scope AS (
    SELECT o.*
    FROM public.session_overrides o
    WHERE o.user_id = v_user_id
      AND (
        (o.applies_on BETWEEN p_from_date AND p_to_date)
        OR (o.new_date IS NOT NULL AND o.new_date BETWEEN p_from_date AND p_to_date)
      )
  ),
  regular_resolved AS (
    SELECT
      rs.dt as occurrence_date,
      rs.s_id as session_id,
      rs.u_id as unit_id,
      rs.u_name as unit_name,
      rs.u_code as unit_code,
      rs.s_category as category,
      rs.s_start_time as start_time,
      rs.s_end_time as end_time,
      COALESCE(ov_vc.new_venue, rs.s_venue) as venue,
      rs.s_instructor as instructor,
      false as is_moved,
      (ov_can.id IS NOT NULL) as is_cancelled,
      (ov_vc.id IS NOT NULL) as is_venue_changed,
      false as is_extra,
      NULL::public.day_of_week as original_day,
      NULL::TIME WITHOUT TIME ZONE as original_start_time,
      CASE WHEN ov_vc.id IS NOT NULL THEN rs.s_venue ELSE NULL END as original_venue,
      COALESCE(ov_can.note, ov_vc.note) as note,
      rs.s_user_edited as user_edited
    FROM recurring_slots rs
    LEFT JOIN overrides_in_scope ov_can 
      ON ov_can.session_id = rs.s_id 
      AND ov_can.applies_on = rs.dt 
      AND ov_can.type = 'cancelled'
    LEFT JOIN overrides_in_scope ov_moved_away 
      ON ov_moved_away.session_id = rs.s_id 
      AND ov_moved_away.applies_on = rs.dt 
      AND ov_moved_away.type = 'moved'
    LEFT JOIN overrides_in_scope ov_vc 
      ON ov_vc.session_id = rs.s_id 
      AND ov_vc.applies_on = rs.dt 
      AND ov_vc.type = 'venue_changed'
    WHERE ov_moved_away.id IS NULL
  ),
  moved_in AS (
    SELECT
      ov.new_date as occurrence_date,
      s.id as session_id,
      s.unit_id as unit_id,
      u.name as unit_name,
      u.code as unit_code,
      s.category as category,
      COALESCE(ov.new_start_time, s.start_time) as start_time,
      COALESCE(ov.new_end_time, s.end_time) as end_time,
      COALESCE(ov.new_venue, s.venue) as venue,
      s.instructor as instructor,
      true as is_moved,
      false as is_cancelled,
      false as is_venue_changed,
      false as is_extra,
      s.day_of_week as original_day,
      s.start_time as original_start_time,
      s.venue as original_venue,
      ov.note as note,
      s.user_edited as user_edited
    FROM overrides_in_scope ov
    JOIN public.timetable_sessions s ON s.id = ov.session_id AND s.review_status != 'needs_review'
    JOIN public.units u ON u.id = s.unit_id
    WHERE ov.type = 'moved'
      AND ov.new_date BETWEEN p_from_date AND p_to_date
  ),
  extras AS (
    SELECT
      ov.applies_on as occurrence_date,
      NULL::UUID as session_id,
      ov.unit_id as unit_id,
      u.name as unit_name,
      u.code as unit_code,
      'other'::session_category as category,
      ov.new_start_time as start_time,
      ov.new_end_time as end_time,
      ov.new_venue as venue,
      NULL::TEXT as instructor,
      false as is_moved,
      false as is_cancelled,
      false as is_venue_changed,
      true as is_extra,
      NULL::public.day_of_week as original_day,
      NULL::TIME WITHOUT TIME ZONE as original_start_time,
      NULL::TEXT as original_venue,
      ov.note as note,
      false as user_edited
    FROM overrides_in_scope ov
    JOIN public.units u ON u.id = ov.unit_id
    WHERE ov.type = 'extra'
      AND ov.applies_on BETWEEN p_from_date AND p_to_date
  )
  SELECT * FROM regular_resolved
  UNION ALL
  SELECT * FROM moved_in
  UNION ALL
  SELECT * FROM extras
  ORDER BY occurrence_date, start_time;
END;
$$;

--> statement-breakpoint
-- Atomic RPC: apply_session_change
CREATE OR REPLACE FUNCTION public.apply_session_change(
  p_session_id UUID,
  p_scope TEXT,
  p_changes JSONB,
  p_week_of DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_session public.timetable_sessions%ROWTYPE;
  v_occurrence_date DATE;
  v_isodow INT;
  v_target_dow INT;
  v_diff JSONB;
  v_new_unit_name TEXT;
  v_new_unit_id UUID;
  v_old_unit_id UUID;
  v_old_unit_name TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_session
  FROM public.timetable_sessions
  WHERE id = p_session_id AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found or access denied';
  END IF;

  IF p_scope = 'all_future' THEN
    v_diff := jsonb_build_object(
      'before', jsonb_build_object(
        'day_of_week', v_session.day_of_week,
        'start_time', v_session.start_time,
        'end_time', v_session.end_time,
        'venue', v_session.venue,
        'category', v_session.category,
        'unit_id', v_session.unit_id
      ),
      'after', p_changes
    );
    PERFORM public._internal_log_session_history(v_user_id, p_session_id, v_diff);

    -- Support unit_name changes
    IF p_changes ? 'unit_name' AND p_changes->>'unit_name' IS NOT NULL AND TRIM(p_changes->>'unit_name') != '' THEN
      v_new_unit_name := TRIM(REGEXP_REPLACE(p_changes->>'unit_name', '\s+', ' ', 'g'));
      
      INSERT INTO public.units (user_id, name)
      VALUES (v_user_id, v_new_unit_name)
      ON CONFLICT (user_id, name) DO NOTHING;

      SELECT id INTO v_new_unit_id
      FROM public.units
      WHERE user_id = v_user_id AND name = v_new_unit_name;

      IF v_new_unit_id IS DISTINCT FROM v_session.unit_id THEN
        SELECT name INTO v_old_unit_name FROM public.units WHERE id = v_session.unit_id;
        PERFORM public._internal_log_session_change(v_user_id, p_session_id, 'unit_name', v_old_unit_name, v_new_unit_name, v_session.field_confidence->>'unit_name');

        v_old_unit_id := v_session.unit_id;

        UPDATE public.timetable_sessions
        SET unit_id = v_new_unit_id
        WHERE id = p_session_id;

        -- Handle old unit if left orphan (no sessions and no overrides reference it)
        IF NOT EXISTS (
          SELECT 1 FROM public.timetable_sessions WHERE unit_id = v_old_unit_id AND id != p_session_id
        ) AND NOT EXISTS (
          SELECT 1 FROM public.session_overrides WHERE unit_id = v_old_unit_id
        ) THEN
          DELETE FROM public.units WHERE id = v_old_unit_id;
        END IF;
      END IF;
    END IF;

    -- Support category changes
    IF p_changes ? 'category' AND (v_session.category::text != (p_changes->>'category')) THEN
      PERFORM public._internal_log_session_change(v_user_id, p_session_id, 'category', v_session.category::text, p_changes->>'category', v_session.field_confidence->>'category');
      UPDATE public.timetable_sessions
      SET category = (p_changes->>'category')::session_category
      WHERE id = p_session_id;
    END IF;

    IF p_changes ? 'venue' AND (v_session.venue IS DISTINCT FROM p_changes->>'venue') THEN
      PERFORM public._internal_log_session_change(v_user_id, p_session_id, 'venue', v_session.venue, p_changes->>'venue', v_session.field_confidence->>'venue');
    END IF;
    IF p_changes ? 'start_time' AND (v_session.start_time::text != (p_changes->>'start_time')) THEN
      PERFORM public._internal_log_session_change(v_user_id, p_session_id, 'start_time', v_session.start_time::text, p_changes->>'start_time', v_session.field_confidence->>'start_time');
    END IF;
    IF p_changes ? 'end_time' AND (v_session.end_time::text != (p_changes->>'end_time')) THEN
      PERFORM public._internal_log_session_change(v_user_id, p_session_id, 'end_time', v_session.end_time::text, p_changes->>'end_time', v_session.field_confidence->>'end_time');
    END IF;
    IF p_changes ? 'day_of_week' AND (v_session.day_of_week::text != (p_changes->>'day_of_week')) THEN
      PERFORM public._internal_log_session_change(v_user_id, p_session_id, 'day_of_week', v_session.day_of_week::text, p_changes->>'day_of_week', v_session.field_confidence->>'day_of_week');
    END IF;

    UPDATE public.timetable_sessions
    SET
      day_of_week = COALESCE((p_changes->>'day_of_week')::public.day_of_week, day_of_week),
      start_time = COALESCE((p_changes->>'start_time')::TIME WITHOUT TIME ZONE, start_time),
      end_time = COALESCE((p_changes->>'end_time')::TIME WITHOUT TIME ZONE, end_time),
      venue = CASE WHEN p_changes ? 'venue' THEN (p_changes->>'venue') ELSE venue END,
      review_status = 'edited',
      user_edited = true,
      updated_at = now()
    WHERE id = p_session_id;

    RETURN jsonb_build_object('success', true, 'scope', 'all_future');

  ELSIF p_scope = 'this_week' THEN
    v_target_dow := CASE v_session.day_of_week
      WHEN 'monday' THEN 1 WHEN 'tuesday' THEN 2 WHEN 'wednesday' THEN 3
      WHEN 'thursday' THEN 4 WHEN 'friday' THEN 5 WHEN 'saturday' THEN 6 WHEN 'sunday' THEN 7
    END;
    v_isodow := EXTRACT(ISODOW FROM p_week_of);
    v_occurrence_date := (p_week_of - (v_isodow - 1)) + (v_target_dow - 1);

    IF p_changes ? 'new_date' OR p_changes ? 'start_time' OR p_changes ? 'end_time' THEN
      INSERT INTO public.session_overrides (
        session_id, user_id, applies_on, type, new_date, new_start_time, new_end_time, new_venue, note
      ) VALUES (
        p_session_id, v_user_id, v_occurrence_date, 'moved',
        (p_changes->>'new_date')::DATE,
        (p_changes->>'start_time')::TIME WITHOUT TIME ZONE,
        (p_changes->>'end_time')::TIME WITHOUT TIME ZONE,
        p_changes->>'venue',
        p_changes->>'note'
      )
      ON CONFLICT (session_id, applies_on) DO UPDATE
      SET
        type = EXCLUDED.type,
        new_date = EXCLUDED.new_date,
        new_start_time = EXCLUDED.new_start_time,
        new_end_time = EXCLUDED.new_end_time,
        new_venue = EXCLUDED.new_venue,
        note = EXCLUDED.note;
    ELSIF p_changes ? 'venue' THEN
      INSERT INTO public.session_overrides (
        session_id, user_id, applies_on, type, new_venue, note
      ) VALUES (
        p_session_id, v_user_id, v_occurrence_date, 'venue_changed',
        p_changes->>'venue',
        p_changes->>'note'
      )
      ON CONFLICT (session_id, applies_on) DO UPDATE
      SET
        type = EXCLUDED.type,
        new_venue = EXCLUDED.new_venue,
        note = EXCLUDED.note;
    END IF;

    RETURN jsonb_build_object('success', true, 'scope', 'this_week', 'occurrence_date', v_occurrence_date);
  ELSE
    RAISE EXCEPTION 'Invalid scope: %. Must be all_future or this_week', p_scope;
  END IF;
END;
$$;

--> statement-breakpoint
-- Atomic RPC: cancel_occurrence
CREATE OR REPLACE FUNCTION public.cancel_occurrence(
  p_session_id UUID,
  p_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.timetable_sessions WHERE id = p_session_id AND user_id = v_user_id) THEN
    RAISE EXCEPTION 'Session not found or access denied';
  END IF;

  INSERT INTO public.session_overrides (session_id, user_id, applies_on, type)
  VALUES (p_session_id, v_user_id, p_date, 'cancelled')
  ON CONFLICT (session_id, applies_on) DO UPDATE
  SET type = 'cancelled';

  RETURN jsonb_build_object('success', true, 'session_id', p_session_id, 'cancelled_date', p_date);
END;
$$;

--> statement-breakpoint
-- Atomic RPC: add_extra_session
CREATE OR REPLACE FUNCTION public.add_extra_session(
  p_unit_id UUID,
  p_date DATE,
  p_details JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_override_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.units WHERE id = p_unit_id AND user_id = v_user_id) THEN
    RAISE EXCEPTION 'Unit not found or access denied';
  END IF;

  INSERT INTO public.session_overrides (
    unit_id, user_id, applies_on, type, new_start_time, new_end_time, new_venue, note
  ) VALUES (
    p_unit_id, v_user_id, p_date, 'extra',
    (p_details->>'start_time')::TIME WITHOUT TIME ZONE,
    (p_details->>'end_time')::TIME WITHOUT TIME ZONE,
    p_details->>'venue',
    p_details->>'note'
  )
  RETURNING id INTO v_override_id;

  RETURN jsonb_build_object('success', true, 'override_id', v_override_id);
END;
$$;

--> statement-breakpoint
-- Atomic RPC: revert_session
CREATE OR REPLACE FUNCTION public.revert_session(
  p_session_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_session public.timetable_sessions%ROWTYPE;
  v_orig JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_session
  FROM public.timetable_sessions
  WHERE id = p_session_id AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found or access denied';
  END IF;

  v_orig := v_session.original_values;

  UPDATE public.timetable_sessions
  SET
    day_of_week = (v_orig->>'day_of_week')::public.day_of_week,
    start_time = (v_orig->>'start_time')::TIME WITHOUT TIME ZONE,
    end_time = (v_orig->>'end_time')::TIME WITHOUT TIME ZONE,
    venue = v_orig->>'venue',
    instructor = v_orig->>'instructor',
    review_status = 'needs_review',
    user_edited = false,
    updated_at = now()
  WHERE id = p_session_id;

  DELETE FROM public.session_overrides
  WHERE session_id = p_session_id;

  RETURN jsonb_build_object('success', true, 'session_id', p_session_id, 'reverted', true);
END;
$$;

--> statement-breakpoint
-- Atomic RPC: confirm_sessions
CREATE OR REPLACE FUNCTION public.confirm_sessions(
  p_session_ids UUID[]
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_count INT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.timetable_sessions
  SET review_status = 'confirmed', updated_at = now()
  WHERE id = ANY(p_session_ids) AND user_id = v_user_id;

  GET DIAGNOSTICS v_count = ROW_COUNT;

  RETURN jsonb_build_object('success', true, 'confirmed_count', v_count);
END;
$$;

--> statement-breakpoint
-- Data Migration: Copy from active timetables into units and timetable_sessions
-- Whitespace normalization and PM wrap normalization applied
INSERT INTO public.units (user_id, name)
SELECT DISTINCT 
  t.user_id,
  TRIM(REGEXP_REPLACE(te.unit_name, '\s+', ' ', 'g')) as name
FROM public.timetable_entries te
JOIN public.timetables t ON t.id = te.timetable_id
WHERE t.status = 'active'
ON CONFLICT (user_id, name) DO NOTHING;

--> statement-breakpoint
WITH normalized_times AS (
  SELECT
    te.id,
    te.timetable_id,
    te.roadmap_id,
    te.day_of_week,
    te.start_time,
    te.end_time,
    te.location,
    te.instructor,
    te.module_type,
    te.confidence,
    te.confirmed,
    te.unit_name,
    t.user_id,
    CASE 
      WHEN te.start_time < '07:00:00'::TIME THEN (te.start_time + INTERVAL '12 hours')::TIME
      ELSE te.start_time
    END AS norm_start,
    CASE 
      WHEN te.end_time < '07:00:00'::TIME THEN (te.end_time + INTERVAL '12 hours')::TIME
      ELSE te.end_time
    END AS norm_end
  FROM public.timetable_entries te
  JOIN public.timetables t ON t.id = te.timetable_id
  WHERE t.status = 'active'
)
INSERT INTO public.timetable_sessions (
  unit_id,
  user_id,
  timetable_id,
  legacy_entry_id,
  roadmap_id,
  day_of_week,
  start_time,
  end_time,
  venue,
  instructor,
  category,
  field_confidence,
  review_status,
  source,
  original_values,
  is_active,
  user_edited
)
SELECT
  u.id as unit_id,
  nt.user_id,
  nt.timetable_id,
  nt.id as legacy_entry_id,
  nt.roadmap_id,
  nt.day_of_week,
  LEAST(nt.norm_start, nt.norm_end) as start_time,
  CASE 
    WHEN nt.norm_start = nt.norm_end THEN (nt.norm_start + INTERVAL '1 hour')::TIME 
    ELSE GREATEST(nt.norm_start, nt.norm_end) 
  END as end_time,
  nt.location as venue,
  nt.instructor,
  CASE nt.module_type::text
    WHEN 'lecture' THEN 'lecture'::session_category
    WHEN 'lab' THEN 'lab'::session_category
    WHEN 'seminar' THEN 'seminar'::session_category
    ELSE 'other'::session_category
  END,
  jsonb_build_object('row_level', nt.confidence::text),
  CASE 
    WHEN nt.end_time <= nt.start_time THEN 'needs_review'::session_review_status
    WHEN nt.confirmed THEN 'confirmed'::session_review_status 
    ELSE 'needs_review'::session_review_status 
  END,
  'ai'::session_source,
  jsonb_build_object(
    'day_of_week', nt.day_of_week,
    'start_time', to_char(nt.start_time, 'HH24:MI:SS'),
    'end_time', to_char(nt.end_time, 'HH24:MI:SS'),
    'venue', nt.location,
    'instructor', nt.instructor,
    'unit_name', nt.unit_name,
    'module_type', nt.module_type::text
  ),
  true,
  false   -- user_edited: AI-generated sessions start unedited
FROM normalized_times nt
JOIN public.units u ON u.user_id = nt.user_id AND u.name = TRIM(REGEXP_REPLACE(nt.unit_name, '\s+', ' ', 'g'))
ON CONFLICT (legacy_entry_id) DO NOTHING;

