-- OG lesson app: first slice tables.
--
-- NOT APPLIED YET. This is meant for the same Supabase project as the
-- student data app, which holds real student data, so it should only be run
-- after Garrett says yes. Every table starts with og_ so nothing here can
-- collide with the existing app's tables, and nothing here changes them.
--
-- Row level security: each row belongs to the signed-in teacher (owner_id),
-- and only that teacher can read or change it.

create table if not exists og_skills (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position integer not null,
  name text not null,
  category text not null,
  -- [{ "id": "...", "grapheme": "sh", "note": null, "isVowel": false }]
  cards jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists og_students (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  -- Later: the matching student in the data app, for the phonological awareness goal link.
  app_student_id text,
  use_own_settings boolean not null default false,
  -- { "pointerSkillId": "...", "mode": "through-pointer" | "ticked", "tickedSkillIds": [] }
  settings jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists og_groups (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  student_ids text[] not null default '{}',
  settings jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists og_words (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text text not null,
  skill_ids text[] not null default '{}',
  tags text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists og_miss_reasons (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null,
  components text[] not null default '{}',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists og_sessions (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  component text not null,
  started_at timestamptz not null,
  session_date date not null,
  group_id text,
  student_ids text[] not null default '{}',
  card_ids text[] not null default '{}'
);

create table if not exists og_misses (
  id text primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id text not null references og_sessions (id) on delete cascade,
  component text not null,
  miss_date date not null,
  student_id text not null,
  card_id text not null,
  skill_id text not null,
  grapheme text not null,
  reason_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- "Yesterday's misses" for the auditory drill queue will look these up by student and date.
create index if not exists og_misses_student_date on og_misses (owner_id, student_id, miss_date);

do $$
declare t text;
begin
  foreach t in array array['og_skills','og_students','og_groups','og_words','og_miss_reasons','og_sessions','og_misses']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "owner can do everything" on %I', t);
    execute format(
      'create policy "owner can do everything" on %I for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())',
      t
    );
  end loop;
end $$;
