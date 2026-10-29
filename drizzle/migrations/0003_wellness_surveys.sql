ALTER TABLE public.sessions DROP CONSTRAINT IF EXISTS sessions_session_type_check;
ALTER TABLE public.sessions ADD CONSTRAINT sessions_session_type_check CHECK (session_type IN ('team_training','physiotherapy','rehab_training','strength_conditioning','hydrotherapy','pilates','recovery'));

-- Is the caller a physio / S&C coach (wellness-detail staff)?
CREATE OR REPLACE FUNCTION public.is_wellness_staff(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('physio','sc_coach'))
$$;
REVOKE EXECUTE ON FUNCTION public.is_wellness_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_wellness_staff(uuid) TO authenticated;

CREATE TABLE public.wellness_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','draft','submitted')),
  submitted_at timestamptz,
  submitted_by uuid,
  recorded_by_staff boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT wellness_surveys_one_per_session UNIQUE (athlete_id, session_id)
);
CREATE INDEX wellness_surveys_athlete_idx ON public.wellness_surveys (athlete_id, submitted_at);
CREATE INDEX wellness_surveys_status_idx ON public.wellness_surveys (status);
GRANT SELECT ON public.wellness_surveys TO authenticated;
GRANT ALL ON public.wellness_surveys TO service_role;
ALTER TABLE public.wellness_surveys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read wellness surveys" ON public.wellness_surveys FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()) OR athlete_id = public.my_athlete_id(auth.uid()));

CREATE TABLE public.wellness_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid NOT NULL REFERENCES public.wellness_surveys(id) ON DELETE CASCADE,
  question text NOT NULL CHECK (question IN ('sleep_quality','sleep_hours','fatigue','soreness','stress','mood','readiness','pain','pain_area','pain_comment')),
  value_numeric numeric,
  value_text text CHECK (value_text IS NULL OR length(value_text) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT wellness_responses_one_per_question UNIQUE (survey_id, question)
);
CREATE INDEX wellness_responses_survey_idx ON public.wellness_responses (survey_id);
GRANT SELECT ON public.wellness_responses TO authenticated;
GRANT ALL ON public.wellness_responses TO service_role;
ALTER TABLE public.wellness_responses ENABLE ROW LEVEL SECURITY;
-- Athlete: own answers. Physio/S&C: everything. Coach: scores and pain yes/no only (no body area or comment).
CREATE POLICY "Read wellness responses" ON public.wellness_responses FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.wellness_surveys s WHERE s.id = survey_id AND (
    s.athlete_id = public.my_athlete_id(auth.uid())
    OR public.is_wellness_staff(auth.uid())
    OR (public.is_staff(auth.uid()) AND question NOT IN ('pain_area','pain_comment'))
  )));

CREATE TABLE public.wellness_flag_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  baseline_surveys integer NOT NULL DEFAULT 5 CHECK (baseline_surveys BETWEEN 2 AND 30),
  fatigue_rise numeric NOT NULL DEFAULT 1 CHECK (fatigue_rise BETWEEN 0.5 AND 4),
  soreness_rise numeric NOT NULL DEFAULT 1 CHECK (soreness_rise BETWEEN 0.5 AND 4),
  decline_surveys integer NOT NULL DEFAULT 3 CHECK (decline_surveys BETWEEN 2 AND 10),
  missed_surveys integer NOT NULL DEFAULT 2 CHECK (missed_surveys BETWEEN 1 AND 10),
  overdue_hours integer NOT NULL DEFAULT 24 CHECK (overdue_hours BETWEEN 1 AND 168),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.wellness_flag_settings (id) VALUES (true);
GRANT SELECT, UPDATE ON public.wellness_flag_settings TO authenticated;
GRANT ALL ON public.wellness_flag_settings TO service_role;
ALTER TABLE public.wellness_flag_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read flag settings" ON public.wellness_flag_settings FOR SELECT TO authenticated USING (public.is_staff(auth.uid()) OR public.my_athlete_id(auth.uid()) IS NOT NULL);
CREATE POLICY "Wellness staff edit flag settings" ON public.wellness_flag_settings FOR UPDATE TO authenticated USING (public.is_wellness_staff(auth.uid())) WITH CHECK (public.is_wellness_staff(auth.uid()));

CREATE TABLE public.wellness_review_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  survey_id uuid REFERENCES public.wellness_surveys(id) ON DELETE CASCADE,
  flag_type text NOT NULL CHECK (flag_type IN ('pain_reported','fatigue_above_baseline','soreness_above_baseline','readiness_declining','sleep_declining')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','dismissed')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  assigned_reviewer uuid,
  review_note text CHECK (review_note IS NULL OR length(review_note) <= 1000),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT wellness_flags_one_per_type UNIQUE (survey_id, flag_type)
);
CREATE INDEX wellness_flags_status_idx ON public.wellness_review_flags (status, created_at);
GRANT SELECT, UPDATE ON public.wellness_review_flags TO authenticated;
GRANT ALL ON public.wellness_review_flags TO service_role;
ALTER TABLE public.wellness_review_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Wellness staff read flags" ON public.wellness_review_flags FOR SELECT TO authenticated USING (public.is_wellness_staff(auth.uid()));
CREATE POLICY "Physio review flags" ON public.wellness_review_flags FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'physio')) WITH CHECK (public.has_role(auth.uid(),'physio'));

CREATE TABLE public.wellness_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid REFERENCES public.wellness_surveys(id) ON DELETE SET NULL,
  flag_id uuid REFERENCES public.wellness_review_flags(id) ON DELETE SET NULL,
  action text NOT NULL,
  actor uuid,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wellness_audit_survey_idx ON public.wellness_audit_log (survey_id);
GRANT SELECT ON public.wellness_audit_log TO authenticated;
GRANT ALL ON public.wellness_audit_log TO service_role;
ALTER TABLE public.wellness_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Physio read audit" ON public.wellness_audit_log FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'physio'));

-- Completed session -> pending survey (no duplicates)
CREATE OR REPLACE FUNCTION public.create_survey_for_session() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    INSERT INTO public.wellness_surveys (athlete_id, session_id, created_by)
    VALUES (NEW.athlete_id, NEW.id, auth.uid())
    ON CONFLICT (athlete_id, session_id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.create_survey_for_session() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER sessions_create_wellness_survey AFTER INSERT OR UPDATE OF status ON public.sessions
  FOR EACH ROW EXECUTE FUNCTION public.create_survey_for_session();
INSERT INTO public.wellness_surveys (athlete_id, session_id)
  SELECT athlete_id, id FROM public.sessions WHERE status = 'completed'
  ON CONFLICT (athlete_id, session_id) DO NOTHING;

-- Only way to write answers. Validates, blocks re-submission, logs, raises review flags.
CREATE OR REPLACE FUNCTION public.save_wellness_survey(_survey_id uuid, _answers jsonb, _submit boolean, _athlete_confirmed boolean DEFAULT false)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s public.wellness_surveys;
  me uuid := auth.uid();
  is_own boolean;
  q text;
  v jsonb;
  cfg public.wellness_flag_settings;
  base_f numeric; base_s numeric; cur_f numeric; cur_s numeric;
  seq numeric[];
  i int; declining boolean;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT * INTO s FROM public.wellness_surveys WHERE id = _survey_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Survey not found'; END IF;
  is_own := s.athlete_id = public.my_athlete_id(me);
  IF NOT is_own THEN
    IF NOT public.is_staff(me) THEN RAISE EXCEPTION 'Not allowed'; END IF;
    IF NOT _athlete_confirmed THEN RAISE EXCEPTION 'Staff may only record answers the athlete has given'; END IF;
  END IF;
  IF s.status = 'submitted' THEN RAISE EXCEPTION 'This survey has already been submitted'; END IF;

  FOR q, v IN SELECT * FROM jsonb_each(COALESCE(_answers, '{}'::jsonb)) LOOP
    IF q NOT IN ('sleep_quality','sleep_hours','fatigue','soreness','stress','mood','readiness','pain','pain_area','pain_comment') THEN
      RAISE EXCEPTION 'Unknown question %', q; END IF;
    IF v IS NULL OR v = 'null'::jsonb THEN
      DELETE FROM public.wellness_responses WHERE survey_id = s.id AND question = q; CONTINUE; END IF;
    IF q IN ('sleep_quality','fatigue','soreness','stress','mood','readiness') THEN
      IF jsonb_typeof(v) <> 'number' OR (v#>>'{}')::numeric NOT IN (1,2,3,4,5) THEN RAISE EXCEPTION '% must be 1-5', q; END IF;
      INSERT INTO public.wellness_responses (survey_id, question, value_numeric) VALUES (s.id, q, (v#>>'{}')::numeric)
        ON CONFLICT (survey_id, question) DO UPDATE SET value_numeric = EXCLUDED.value_numeric, value_text = NULL;
    ELSIF q = 'sleep_hours' THEN
      IF jsonb_typeof(v) <> 'number' OR (v#>>'{}')::numeric < 0 OR (v#>>'{}')::numeric > 16 THEN RAISE EXCEPTION 'Sleep hours must be 0-16'; END IF;
      INSERT INTO public.wellness_responses (survey_id, question, value_numeric) VALUES (s.id, q, round((v#>>'{}')::numeric, 1))
        ON CONFLICT (survey_id, question) DO UPDATE SET value_numeric = EXCLUDED.value_numeric, value_text = NULL;
    ELSIF q = 'pain' THEN
      IF jsonb_typeof(v) <> 'boolean' THEN RAISE EXCEPTION 'Pain must be yes or no'; END IF;
      INSERT INTO public.wellness_responses (survey_id, question, value_text) VALUES (s.id, q, CASE WHEN v::boolean THEN 'yes' ELSE 'no' END)
        ON CONFLICT (survey_id, question) DO UPDATE SET value_text = EXCLUDED.value_text, value_numeric = NULL;
    ELSE
      IF jsonb_typeof(v) <> 'string' OR length(v#>>'{}') > 500 THEN RAISE EXCEPTION '% too long', q; END IF;
      IF btrim(v#>>'{}') = '' THEN DELETE FROM public.wellness_responses WHERE survey_id = s.id AND question = q; CONTINUE; END IF;
      INSERT INTO public.wellness_responses (survey_id, question, value_text) VALUES (s.id, q, btrim(v#>>'{}'))
        ON CONFLICT (survey_id, question) DO UPDATE SET value_text = EXCLUDED.value_text, value_numeric = NULL;
    END IF;
  END LOOP;
  -- pain area/comment only kept when pain = yes
  IF NOT EXISTS (SELECT 1 FROM public.wellness_responses WHERE survey_id = s.id AND question = 'pain' AND value_text = 'yes') THEN
    DELETE FROM public.wellness_responses WHERE survey_id = s.id AND question IN ('pain_area','pain_comment');
  END IF;

  IF NOT _submit THEN
    UPDATE public.wellness_surveys SET status = 'draft', updated_at = now() WHERE id = s.id;
    INSERT INTO public.wellness_audit_log (survey_id, action, actor) VALUES (s.id, 'draft_saved', me);
    RETURN 'draft';
  END IF;

  IF (SELECT count(*) FROM public.wellness_responses WHERE survey_id = s.id
      AND question IN ('sleep_quality','sleep_hours','fatigue','soreness','stress','mood','readiness','pain')) < 8 THEN
    RAISE EXCEPTION 'Please answer every question before submitting';
  END IF;

  UPDATE public.wellness_surveys SET status = 'submitted', submitted_at = now(), submitted_by = me,
    recorded_by_staff = NOT is_own, updated_at = now() WHERE id = s.id;
  INSERT INTO public.wellness_audit_log (survey_id, action, actor, snapshot)
    SELECT s.id, CASE WHEN is_own THEN 'submitted' ELSE 'recorded_by_staff' END, me,
      jsonb_object_agg(question, COALESCE(to_jsonb(value_numeric), to_jsonb(value_text)))
    FROM public.wellness_responses WHERE survey_id = s.id;

  -- Review flags (not diagnoses)
  SELECT * INTO cfg FROM public.wellness_flag_settings LIMIT 1;
  IF EXISTS (SELECT 1 FROM public.wellness_responses WHERE survey_id = s.id AND question = 'pain' AND value_text = 'yes') THEN
    INSERT INTO public.wellness_review_flags (athlete_id, survey_id, flag_type, details)
    VALUES (s.athlete_id, s.id, 'pain_reported', jsonb_build_object('submitted_at', now())) ON CONFLICT DO NOTHING;
  END IF;

  SELECT value_numeric INTO cur_f FROM public.wellness_responses WHERE survey_id = s.id AND question = 'fatigue';
  SELECT value_numeric INTO cur_s FROM public.wellness_responses WHERE survey_id = s.id AND question = 'soreness';
  WITH prev AS (
    SELECT id FROM public.wellness_surveys WHERE athlete_id = s.athlete_id AND status = 'submitted' AND id <> s.id
    ORDER BY submitted_at DESC LIMIT cfg.baseline_surveys
  )
  SELECT avg(value_numeric) FILTER (WHERE question = 'fatigue'), avg(value_numeric) FILTER (WHERE question = 'soreness')
    INTO base_f, base_s
  FROM public.wellness_responses WHERE survey_id IN (SELECT id FROM prev)
  HAVING count(DISTINCT survey_id) >= cfg.baseline_surveys;
  IF base_f IS NOT NULL AND cur_f >= base_f + cfg.fatigue_rise THEN
    INSERT INTO public.wellness_review_flags (athlete_id, survey_id, flag_type, details)
    VALUES (s.athlete_id, s.id, 'fatigue_above_baseline', jsonb_build_object('value', cur_f, 'baseline', round(base_f,2), 'threshold', cfg.fatigue_rise, 'baseline_surveys', cfg.baseline_surveys)) ON CONFLICT DO NOTHING;
  END IF;
  IF base_s IS NOT NULL AND cur_s >= base_s + cfg.soreness_rise THEN
    INSERT INTO public.wellness_review_flags (athlete_id, survey_id, flag_type, details)
    VALUES (s.athlete_id, s.id, 'soreness_above_baseline', jsonb_build_object('value', cur_s, 'baseline', round(base_s,2), 'threshold', cfg.soreness_rise, 'baseline_surveys', cfg.baseline_surveys)) ON CONFLICT DO NOTHING;
  END IF;

  FOREACH q IN ARRAY ARRAY['readiness','sleep_quality'] LOOP
    SELECT array_agg(val ORDER BY at) INTO seq FROM (
      SELECT r.value_numeric AS val, ws.submitted_at AS at FROM public.wellness_surveys ws
      JOIN public.wellness_responses r ON r.survey_id = ws.id AND r.question = q
      WHERE ws.athlete_id = s.athlete_id AND ws.status = 'submitted'
      ORDER BY ws.submitted_at DESC LIMIT cfg.decline_surveys
    ) t;
    IF array_length(seq, 1) = cfg.decline_surveys THEN
      declining := true;
      FOR i IN 2..array_length(seq,1) LOOP IF seq[i] >= seq[i-1] THEN declining := false; END IF; END LOOP;
      IF declining THEN
        INSERT INTO public.wellness_review_flags (athlete_id, survey_id, flag_type, details)
        VALUES (s.athlete_id, s.id, CASE WHEN q = 'readiness' THEN 'readiness_declining' ELSE 'sleep_declining' END,
          jsonb_build_object('values', to_jsonb(seq), 'surveys', cfg.decline_surveys)) ON CONFLICT DO NOTHING;
      END IF;
    END IF;
  END LOOP;
  RETURN 'submitted';
END $$;
REVOKE EXECUTE ON FUNCTION public.save_wellness_survey(uuid, jsonb, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_wellness_survey(uuid, jsonb, boolean, boolean) TO authenticated;

-- Physio review: logged
CREATE OR REPLACE FUNCTION public.log_flag_review() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.reviewed_by := auth.uid(); NEW.reviewed_at := now();
  INSERT INTO public.wellness_audit_log (survey_id, flag_id, action, actor, snapshot)
  VALUES (NEW.survey_id, NEW.id, 'flag_' || NEW.status, auth.uid(), jsonb_build_object('note', NEW.review_note, 'previous_status', OLD.status));
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_flag_review() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER wellness_flags_log_review BEFORE UPDATE ON public.wellness_review_flags FOR EACH ROW EXECUTE FUNCTION public.log_flag_review();