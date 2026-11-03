CREATE SEQUENCE IF NOT EXISTS public.injury_code_seq;
ALTER TABLE public.injuries
  ADD COLUMN injury_code text NOT NULL DEFAULT ('INJ-' || lpad(nextval('public.injury_code_seq')::text, 4, '0')),
  ADD COLUMN body_region text,
  ADD COLUMN side text,
  ADD COLUMN phase text,
  ADD COLUMN next_review date,
  ADD COLUMN archived boolean NOT NULL DEFAULT false,
  ADD COLUMN archived_at timestamptz,
  ADD COLUMN cleared_by uuid,
  ADD COLUMN cleared_at timestamptz;

ALTER TABLE public.sessions ADD COLUMN injury_id uuid REFERENCES public.injuries(id);
ALTER TABLE public.reviews ADD COLUMN injury_id uuid REFERENCES public.injuries(id);

CREATE TABLE public.injury_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  injury_id uuid NOT NULL REFERENCES public.injuries(id) ON DELETE CASCADE,
  field text NOT NULL,
  old_value text,
  new_value text,
  actor uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.injury_events TO authenticated;
GRANT ALL ON public.injury_events TO service_role;
ALTER TABLE public.injury_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read injury events" ON public.injury_events FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

CREATE TABLE public.injury_clinical_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  injury_id uuid NOT NULL REFERENCES public.injuries(id) ON DELETE CASCADE,
  note text NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.injury_clinical_notes TO authenticated;
GRANT ALL ON public.injury_clinical_notes TO service_role;
ALTER TABLE public.injury_clinical_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Physio doctor notes" ON public.injury_clinical_notes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'physio') OR public.has_role(auth.uid(),'doctor'))
  WITH CHECK (public.has_role(auth.uid(),'physio') OR public.has_role(auth.uid(),'doctor'));

CREATE OR REPLACE FUNCTION public.log_injury_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO injury_events(injury_id, field, new_value, actor) VALUES (NEW.id, 'created', NEW.status, auth.uid());
    IF NEW.phase IS NOT NULL THEN INSERT INTO injury_events(injury_id, field, new_value, actor) VALUES (NEW.id, 'phase', NEW.phase, auth.uid()); END IF;
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN INSERT INTO injury_events(injury_id, field, old_value, new_value, actor) VALUES (NEW.id,'status',OLD.status,NEW.status,auth.uid()); END IF;
  IF NEW.phase IS DISTINCT FROM OLD.phase THEN INSERT INTO injury_events(injury_id, field, old_value, new_value, actor) VALUES (NEW.id,'phase',OLD.phase,NEW.phase,auth.uid()); END IF;
  IF NEW.next_review IS DISTINCT FROM OLD.next_review THEN INSERT INTO injury_events(injury_id, field, old_value, new_value, actor) VALUES (NEW.id,'next_review',OLD.next_review::text,NEW.next_review::text,auth.uid()); END IF;
  IF NEW.archived IS DISTINCT FROM OLD.archived THEN INSERT INTO injury_events(injury_id, field, old_value, new_value, actor) VALUES (NEW.id,'archived',OLD.archived::text,NEW.archived::text,auth.uid()); END IF;
  IF NEW.cleared_at IS DISTINCT FROM OLD.cleared_at THEN INSERT INTO injury_events(injury_id, field, old_value, new_value, actor) VALUES (NEW.id,'cleared',OLD.cleared_at::text,NEW.cleared_at::text,auth.uid()); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER injuries_log AFTER INSERT OR UPDATE ON public.injuries FOR EACH ROW EXECUTE FUNCTION public.log_injury_change();

CREATE OR REPLACE FUNCTION public.guard_injury_clear() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.cleared_at IS DISTINCT FROM OLD.cleared_at OR NEW.archived IS DISTINCT FROM OLD.archived THEN
    IF auth.uid() IS NOT NULL AND NOT (has_role(auth.uid(),'physio') OR has_role(auth.uid(),'doctor')) THEN
      RAISE EXCEPTION 'Only a physiotherapist or doctor can clear or archive an injury';
    END IF;
    IF NEW.cleared_at IS NOT NULL AND OLD.cleared_at IS NULL THEN NEW.cleared_by := auth.uid(); END IF;
    IF NEW.archived AND NOT OLD.archived THEN NEW.archived_at := now(); END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER injuries_guard_clear BEFORE UPDATE ON public.injuries FOR EACH ROW EXECUTE FUNCTION public.guard_injury_clear();

CREATE OR REPLACE FUNCTION public.guard_injury_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM rehab_plans WHERE injury_id = OLD.id)
    OR EXISTS (SELECT 1 FROM sessions WHERE injury_id = OLD.id)
    OR EXISTS (SELECT 1 FROM reviews WHERE injury_id = OLD.id)
    OR EXISTS (SELECT 1 FROM medical_followups WHERE injury_id = OLD.id)
    OR EXISTS (SELECT 1 FROM surgeries WHERE injury_id = OLD.id) THEN
    RAISE EXCEPTION 'This injury has linked records. Archive it instead.';
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER injuries_guard_delete BEFORE DELETE ON public.injuries FOR EACH ROW EXECUTE FUNCTION public.guard_injury_delete();

DROP POLICY "Staff delete injuries" ON public.injuries;
CREATE POLICY "Physio doctor delete injuries" ON public.injuries FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'physio') OR public.has_role(auth.uid(),'doctor'));

DROP FUNCTION IF EXISTS public.my_injury_summary();
CREATE FUNCTION public.my_injury_summary() RETURNS TABLE(id uuid, category text, body_region text, status text, registered_on date, expected_return date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.id, i.category, i.body_region, i.status, i.registered_on, i.expected_return
  FROM injuries i WHERE i.athlete_id = my_athlete_id(auth.uid()) AND NOT i.archived
  ORDER BY i.registered_on DESC
$$;
GRANT EXECUTE ON FUNCTION public.my_injury_summary() TO authenticated;