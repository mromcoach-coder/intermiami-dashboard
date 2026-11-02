ALTER TABLE public.sessions
  ADD COLUMN pain_pre smallint CHECK (pain_pre BETWEEN 0 AND 10),
  ADD COLUMN pain_post smallint CHECK (pain_post BETWEEN 0 AND 10),
  ADD COLUMN phase text,
  ADD COLUMN objective text,
  ADD COLUMN sleep_quality smallint CHECK (sleep_quality BETWEEN 1 AND 5),
  ADD COLUMN fatigue smallint CHECK (fatigue BETWEEN 0 AND 10),
  ADD COLUMN soreness smallint CHECK (soreness BETWEEN 0 AND 10),
  ADD COLUMN stress smallint CHECK (stress BETWEEN 0 AND 10),
  ADD COLUMN gps_distance_m integer CHECK (gps_distance_m >= 0),
  ADD COLUMN gps_hsr_m integer CHECK (gps_hsr_m >= 0);