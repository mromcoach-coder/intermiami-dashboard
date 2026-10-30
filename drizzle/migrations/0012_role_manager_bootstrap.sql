CREATE OR REPLACE FUNCTION public.can_manage_roles(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('doctor','physio','sc_coach'))
  or (
    -- Bootstrap: until a doctor, physio or S&C coach exists, staff may appoint the first one.
    not exists (select 1 from public.user_roles where role in ('doctor','physio','sc_coach'))
    and exists (select 1 from public.user_roles where user_id = _user_id and role = 'coach')
  )
$$;