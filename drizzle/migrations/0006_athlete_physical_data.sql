ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS birth_date date;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS height_cm integer CHECK (height_cm IS NULL OR height_cm BETWEEN 120 AND 230);
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS weight_kg numeric(5,1) CHECK (weight_kg IS NULL OR weight_kg BETWEEN 30 AND 150);
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS physical_source text;