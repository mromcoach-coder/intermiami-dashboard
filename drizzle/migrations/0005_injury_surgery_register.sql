ALTER TABLE public.injuries ADD COLUMN IF NOT EXISTS expected_return date;
ALTER TABLE public.injuries ADD COLUMN IF NOT EXISTS resolved_on date;

CREATE TABLE public.surgeries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id),
  injury_id uuid REFERENCES public.injuries(id),
  procedure text NOT NULL CHECK (char_length(procedure) BETWEEN 2 AND 200),
  surgery_date date NOT NULL,
  surgeon text,
  hospital text,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','recovering','cleared')),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.surgeries TO authenticated;
GRANT ALL ON public.surgeries TO service_role;
ALTER TABLE public.surgeries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff manage surgeries" ON public.surgeries FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE INDEX surgeries_athlete_idx ON public.surgeries(athlete_id);

CREATE TABLE public.medical_followups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id),
  injury_id uuid REFERENCES public.injuries(id),
  surgery_id uuid REFERENCES public.surgeries(id),
  followup_date date NOT NULL DEFAULT CURRENT_DATE,
  note text NOT NULL CHECK (char_length(note) BETWEEN 2 AND 1000),
  next_followup date,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (injury_id IS NOT NULL OR surgery_id IS NOT NULL)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.medical_followups TO authenticated;
GRANT ALL ON public.medical_followups TO service_role;
ALTER TABLE public.medical_followups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff manage followups" ON public.medical_followups FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE INDEX medical_followups_athlete_idx ON public.medical_followups(athlete_id);