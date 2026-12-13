-- Alsalam Supermarket shift schedule: database setup
-- Anyone with the link can VIEW the schedule. Only emails listed in public.editors can change it.

create table if not exists public.stores (
  id   text primary key,
  name text not null,
  tag  text not null default '',
  sort int  not null default 0
);

create table if not exists public.staff (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.shifts (
  id          uuid primary key default gen_random_uuid(),
  week_start  date not null,
  day         smallint not null check (day between 0 and 6),
  staff_name  text not null,
  store       text not null references public.stores(id) on update cascade,
  start_min   int not null check (start_min between 0 and 1440),
  end_min     int not null check (end_min <= 1440 and end_min > start_min),
  break_start int,
  break_end   int,
  note        text not null default '',
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid(),
  check ((break_start is null and break_end is null)
      or (break_start >= start_min and break_end <= end_min and break_end > break_start))
);
create index if not exists shifts_week_idx on public.shifts (week_start);

-- Managers allowed to edit (add rows here by email)
create table if not exists public.editors (
  email text primary key
);

create or replace function public.is_editor()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.editors
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_editor() to anon, authenticated;

alter table public.stores  enable row level security;
alter table public.staff   enable row level security;
alter table public.shifts  enable row level security;
alter table public.editors enable row level security;  -- no policies: hidden from the app

create policy "anyone can read stores" on public.stores for select to anon, authenticated using (true);
create policy "editors manage stores"  on public.stores for all to authenticated using (public.is_editor()) with check (public.is_editor());

create policy "anyone can read staff"  on public.staff for select to anon, authenticated using (true);
create policy "editors manage staff"   on public.staff for all to authenticated using (public.is_editor()) with check (public.is_editor());

create policy "anyone can read shifts" on public.shifts for select to anon, authenticated using (true);
create policy "editors manage shifts"  on public.shifts for all to authenticated using (public.is_editor()) with check (public.is_editor());

-- live updates in the app
alter publication supabase_realtime add table public.shifts, public.staff, public.stores;

insert into public.stores (id, name, tag, sort) values
  ('S', 'South', '', 0),
  ('N', 'North', 'NORTH', 1)
on conflict (id) do nothing;
