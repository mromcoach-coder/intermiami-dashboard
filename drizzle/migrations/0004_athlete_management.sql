CREATE SEQUENCE IF NOT EXISTS public.athlete_code_seq START 1;
GRANT USAGE ON SEQUENCE public.athlete_code_seq TO authenticated, service_role;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS sport text NOT NULL DEFAULT 'Football';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS athlete_code text;
UPDATE public.athletes SET athlete_code = 'ATH-' || lpad(nextval('public.athlete_code_seq')::text, 4, '0') WHERE athlete_code IS NULL;
ALTER TABLE public.athletes ALTER COLUMN athlete_code SET DEFAULT ('ATH-' || lpad(nextval('public.athlete_code_seq')::text, 4, '0'));
ALTER TABLE public.athletes ALTER COLUMN athlete_code SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS athletes_athlete_code_key ON public.athletes(athlete_code);