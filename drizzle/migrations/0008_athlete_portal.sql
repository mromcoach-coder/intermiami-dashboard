ALTER TABLE public.rehab_plans ADD COLUMN IF NOT EXISTS plan_name text, ADD COLUMN IF NOT EXISTS athlete_instructions text;

CREATE TABLE public.rehab_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.rehab_plans(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  description text CHECK (char_length(description) <= 2000),
  sets integer CHECK (sets BETWEEN 1 AND 50),
  reps integer CHECK (reps BETWEEN 1 AND 500),
  duration_minutes integer CHECK (duration_minutes BETWEEN 1 AND 600),
  instructions text CHECK (char_length(instructions) <= 2000),
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX rehab_exercises_plan_idx ON public.rehab_exercises(plan_id, sort_order);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rehab_exercises TO authenticated;
GRANT ALL ON public.rehab_exercises TO service_role;
ALTER TABLE public.rehab_exercises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read exercises" ON public.rehab_exercises FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.rehab_plans p WHERE p.id = plan_id AND p.athlete_id = public.my_athlete_id(auth.uid())));
CREATE POLICY "Staff insert exercises" ON public.rehab_exercises FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff update exercises" ON public.rehab_exercises FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff delete exercises" ON public.rehab_exercises FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));

-- Staff-only injury details: athletes no longer read injury rows directly
DROP POLICY "Read injuries" ON public.injuries;
CREATE POLICY "Staff read injuries" ON public.injuries FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.my_injury_summary()
RETURNS TABLE(id uuid, category text, status text, registered_on date, expected_return date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.id, i.category, i.status, i.registered_on, i.expected_return
  FROM public.injuries i WHERE i.athlete_id = public.my_athlete_id(auth.uid())
  ORDER BY i.registered_on DESC
$$;
REVOKE ALL ON FUNCTION public.my_injury_summary() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_injury_summary() TO authenticated;