ALTER TABLE public.rehab_plans ADD COLUMN approved_at timestamptz;
ALTER TABLE public.rehab_plans ADD COLUMN approved_by uuid;
COMMENT ON COLUMN public.rehab_plans.approved_at IS 'Set when a physio approves the plan; athletes only see approved plans.';
COMMENT ON COLUMN public.rehab_plans.approved_by IS 'Staff user who approved the plan.';

DROP POLICY "Read plans" ON public.rehab_plans;
CREATE POLICY "Read plans" ON public.rehab_plans FOR SELECT TO authenticated
  USING (is_staff(auth.uid()) OR (athlete_id = my_athlete_id(auth.uid()) AND approved_at IS NOT NULL));

DROP POLICY "Read exercises" ON public.rehab_exercises;
CREATE POLICY "Read exercises" ON public.rehab_exercises FOR SELECT TO authenticated
  USING (is_staff(auth.uid()) OR (EXISTS (SELECT 1 FROM rehab_plans p WHERE p.id = rehab_exercises.plan_id AND p.athlete_id = my_athlete_id(auth.uid()) AND p.approved_at IS NOT NULL)));