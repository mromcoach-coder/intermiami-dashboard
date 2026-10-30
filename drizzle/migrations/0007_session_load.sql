ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 600);
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS rpe integer CHECK (rpe IS NULL OR rpe BETWEEN 1 AND 10);
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS comment text CHECK (comment IS NULL OR char_length(comment) <= 1000);
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS session_load integer GENERATED ALWAYS AS (duration_minutes * rpe) STORED;