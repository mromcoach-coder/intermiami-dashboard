CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('coach','sc_coach','physio','doctor'))
$$;

CREATE OR REPLACE FUNCTION public.can_manage_roles(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('doctor','physio','sc_coach'))
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_roles(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_roles(uuid) TO authenticated;

DROP POLICY IF EXISTS "Staff assign roles" ON public.user_roles;
DROP POLICY IF EXISTS "Staff remove roles" ON public.user_roles;
CREATE POLICY "Role managers assign roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.can_manage_roles(auth.uid()));
CREATE POLICY "Role managers remove roles" ON public.user_roles FOR DELETE TO authenticated USING (public.can_manage_roles(auth.uid()));
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_role_uniq ON public.user_roles(user_id, role);

-- Only role managers may change which login an athlete profile is linked to.
CREATE OR REPLACE FUNCTION public.guard_athlete_link() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if new.user_id is distinct from old.user_id and auth.uid() is not null and not public.can_manage_roles(auth.uid()) then
    raise exception 'Only doctors, physiotherapists or S&C coaches can link athlete accounts';
  end if;
  return new;
end $$;
DROP TRIGGER IF EXISTS athletes_guard_link ON public.athletes;
CREATE TRIGGER athletes_guard_link BEFORE UPDATE ON public.athletes FOR EACH ROW EXECUTE FUNCTION public.guard_athlete_link();

CREATE OR REPLACE FUNCTION public.list_app_users() RETURNS TABLE(id uuid, email text, full_name text, roles text[], athlete_id uuid, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if not public.can_manage_roles(auth.uid()) then raise exception 'Not authorized'; end if;
  return query
    select u.id, u.email::text, p.full_name,
      coalesce((select array_agg(r.role::text order by r.role) from public.user_roles r where r.user_id = u.id), '{}'),
      (select a.id from public.athletes a where a.user_id = u.id limit 1), u.created_at
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.created_at;
end $$;
REVOKE EXECUTE ON FUNCTION public.list_app_users() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.list_app_users() TO authenticated;