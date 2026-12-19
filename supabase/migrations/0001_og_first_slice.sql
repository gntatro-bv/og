-- OG lesson app: its own table in the Supabase project it shares with the
-- student data app.
--
-- This ONLY ADDS one new table, og_app_state. It does not change, rename or
-- drop anything that already exists. Run it once in the Supabase dashboard:
-- SQL Editor -> New query -> paste -> Run.
--
-- Each teacher gets one row holding their whole OG app setup (scope and
-- sequence, groups, students, word bank, miss checkboxes, drill sessions and
-- misses) as JSON. Row level security means a signed-in teacher can only
-- read and write their own row.

create table if not exists public.og_app_state (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.og_app_state enable row level security;

drop policy if exists "og_app_state: owner reads" on public.og_app_state;
create policy "og_app_state: owner reads" on public.og_app_state
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists "og_app_state: owner inserts" on public.og_app_state;
create policy "og_app_state: owner inserts" on public.og_app_state
  for insert to authenticated with check (owner_id = auth.uid());

drop policy if exists "og_app_state: owner updates" on public.og_app_state;
create policy "og_app_state: owner updates" on public.og_app_state
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
