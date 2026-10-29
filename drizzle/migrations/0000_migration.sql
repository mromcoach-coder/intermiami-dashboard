-- Roles
create type public.app_role as enum ('coach', 'sc_coach', 'physio', 'athlete');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('coach','sc_coach','physio'))
$$;

create policy "Own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff(auth.uid()));
create policy "Own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Own profile update" on public.profiles for update to authenticated using (id = auth.uid());

create policy "Read own roles or staff" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_staff(auth.uid()));
create policy "Staff assign roles" on public.user_roles for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff remove roles" on public.user_roles for delete to authenticated using (public.is_staff(auth.uid()));

-- New users get a profile; the very first account becomes a coach so someone can manage roles.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  if not exists (select 1 from public.user_roles) then
    insert into public.user_roles (user_id, role) values (new.id, 'coach');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Roster (public roster info only, kept separate from clinical records)
create table public.athletes (
  id uuid primary key default gen_random_uuid(),
  full_name text not null unique,
  jersey_number int,
  position text,
  team text not null default 'First Team',
  roster_status text not null default 'active',
  roster_source text,
  user_id uuid unique,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.athletes to authenticated;
grant all on public.athletes to service_role;
alter table public.athletes enable row level security;

create or replace function public.my_athlete_id(_user_id uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.athletes where user_id = _user_id limit 1
$$;

create policy "Staff read athletes" on public.athletes for select to authenticated using (public.is_staff(auth.uid()) or user_id = auth.uid());
create policy "Staff insert athletes" on public.athletes for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff update athletes" on public.athletes for update to authenticated using (public.is_staff(auth.uid()));
create policy "Staff delete athletes" on public.athletes for delete to authenticated using (public.is_staff(auth.uid()));

-- Clinical tables
create table public.injuries (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  category text not null check (category in ('Hamstring','Knee','Ankle','Groin','Calf','Other')),
  description text,
  registered_on date not null default current_date,
  responsible_staff text,
  status text not null default 'active' check (status in ('active','resolved')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.rehab_plans (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  injury_id uuid references public.injuries(id) on delete set null,
  phase text not null check (phase in ('early','intermediate','advanced')),
  status text not null default 'on_track' check (status in ('on_track','progressing','monitoring','completed')),
  next_review date,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  session_type text not null check (session_type in ('physiotherapy','rehab_training','strength_conditioning','hydrotherapy','pilates','recovery')),
  starts_at timestamptz not null,
  location text,
  staff_name text,
  status text not null default 'scheduled' check (status in ('scheduled','in_progress','completed','missed','cancelled')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  review_type text not null,
  scheduled_for date not null,
  responsible_staff text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.clinical_notes (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  note text not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.injuries, public.rehab_plans, public.sessions, public.reviews, public.clinical_notes to authenticated;
grant all on public.injuries, public.rehab_plans, public.sessions, public.reviews, public.clinical_notes to service_role;
alter table public.injuries enable row level security;
alter table public.rehab_plans enable row level security;
alter table public.sessions enable row level security;
alter table public.reviews enable row level security;
alter table public.clinical_notes enable row level security;

-- Staff manage everything; athletes read only their own rows.
create policy "Read injuries" on public.injuries for select to authenticated using (public.is_staff(auth.uid()) or athlete_id = public.my_athlete_id(auth.uid()));
create policy "Staff write injuries" on public.injuries for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff update injuries" on public.injuries for update to authenticated using (public.is_staff(auth.uid()));
create policy "Staff delete injuries" on public.injuries for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Read plans" on public.rehab_plans for select to authenticated using (public.is_staff(auth.uid()) or athlete_id = public.my_athlete_id(auth.uid()));
create policy "Staff write plans" on public.rehab_plans for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff update plans" on public.rehab_plans for update to authenticated using (public.is_staff(auth.uid()));
create policy "Staff delete plans" on public.rehab_plans for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Read sessions" on public.sessions for select to authenticated using (public.is_staff(auth.uid()) or athlete_id = public.my_athlete_id(auth.uid()));
create policy "Staff write sessions" on public.sessions for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff update sessions" on public.sessions for update to authenticated using (public.is_staff(auth.uid()));
create policy "Staff delete sessions" on public.sessions for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Read reviews" on public.reviews for select to authenticated using (public.is_staff(auth.uid()) or athlete_id = public.my_athlete_id(auth.uid()));
create policy "Staff write reviews" on public.reviews for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff update reviews" on public.reviews for update to authenticated using (public.is_staff(auth.uid()));
create policy "Staff delete reviews" on public.reviews for delete to authenticated using (public.is_staff(auth.uid()));

create policy "Staff only notes" on public.clinical_notes for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- Verified roster import (official club roster page, 29 Oct 2026). Repeatable: only roster fields update; clinical data untouched.
insert into public.athletes (full_name, jersey_number, position, roster_source) values
('Gonzalo Luján',2,'Defender','intermiamicf.com/club/roster'),
('Sergio Reguilón',3,'Defender','intermiamicf.com/club/roster'),
('Facundo Mura',4,'Defender','intermiamicf.com/club/roster'),
('Casemiro',5,'Midfielder','intermiamicf.com/club/roster'),
('Rodrigo De Paul',7,'Midfielder','intermiamicf.com/club/roster'),
('Telasco Segovia',8,'Midfielder','intermiamicf.com/club/roster'),
('Luis Suárez',9,'Forward','intermiamicf.com/club/roster'),
('Lionel Messi',10,'Forward','intermiamicf.com/club/roster'),
('Luis Barraza',13,'Goalkeeper','intermiamicf.com/club/roster'),
('Fricio Caicedo',15,'Defender','intermiamicf.com/club/roster'),
('Micael dos Santos Silva',16,'Defender','intermiamicf.com/club/roster'),
('Ian Fray',17,'Defender','intermiamicf.com/club/roster'),
('Germán Berterame',19,'Forward','intermiamicf.com/club/roster'),
('Santiago Morales',20,'Midfielder','intermiamicf.com/club/roster'),
('Tadeo Allende',21,'Forward','intermiamicf.com/club/roster'),
('David Ayala',22,'Midfielder','intermiamicf.com/club/roster'),
('Mateo Silvetti',24,'Forward','intermiamicf.com/club/roster'),
('Tyler Hall',26,'Defender','intermiamicf.com/club/roster'),
('Rocco Ríos Novo',34,'Goalkeeper','intermiamicf.com/club/roster'),
('Maximiliano Falcón',37,'Defender','intermiamicf.com/club/roster'),
('Yannick Bright',42,'Midfielder','intermiamicf.com/club/roster'),
('Lovend’s Delinois',54,'Forward','intermiamicf.com/club/roster'),
('Daniel Pinter',56,'Forward','intermiamicf.com/club/roster'),
('Preston Plambeck',59,'Midfielder','intermiamicf.com/club/roster'),
('Israel Boatwright',62,'Defender','intermiamicf.com/club/roster'),
('Daniel Sumalla',70,'Defender','intermiamicf.com/club/roster'),
('Cesar Abadia',76,'Defender','intermiamicf.com/club/roster'),
('Matías Galarza',80,'Midfielder','intermiamicf.com/club/roster'),
('Alexander Shaw',88,'Midfielder','intermiamicf.com/club/roster'),
('Dayne St. Clair',97,'Goalkeeper','intermiamicf.com/club/roster'),
('Riquelme Fillipi',null,'Forward','intermiamicf.com/club/roster')
on conflict (full_name) do update set jersey_number = excluded.jersey_number, position = excluded.position, roster_source = excluded.roster_source, updated_at = now();