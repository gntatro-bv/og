-- Structured Literacy app: its own storage in the Supabase project it shares with the
-- student data app.
--
-- This ONLY ADDS one new table (sl_vault) and two functions (sl_vault_get,
-- sl_vault_put). It does not change, rename or drop anything that already
-- exists. Safe to run twice. Run it in the Supabase dashboard:
-- SQL Editor -> New query -> paste -> Run.
--
-- Like the student data app, the Structured Literacy app locks (encrypts) its data on the
-- device before sending it, so this table only ever holds scrambled text.
-- Each row is named by a one-way hash of the teacher's vault code, so a row
-- can't be found or read without the code.
--
-- Nobody can read or list the table directly: row level security is on with
-- no policies. The app goes through the two functions, which only ever
-- return or replace the one row whose id it already knows.

create table if not exists public.sl_vault (
  id text primary key check (id ~ '^[0-9a-f]{64}$'),
  payload text not null check (length(payload) < 20000000),
  updated_at timestamptz not null default now()
);

alter table public.sl_vault enable row level security;
revoke all on public.sl_vault from anon, authenticated;

create or replace function public.sl_vault_get(p_id text)
returns table (payload text, updated_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select v.payload, v.updated_at from public.sl_vault v where v.id = p_id;
$$;

create or replace function public.sl_vault_put(p_id text, p_payload text)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  saved timestamptz := now();
begin
  if p_id !~ '^[0-9a-f]{64}$' then
    raise exception 'bad vault id';
  end if;
  if p_payload is null or p_payload !~ '^v1\.' then
    raise exception 'only locked data can be saved';
  end if;
  insert into public.sl_vault (id, payload, updated_at)
  values (p_id, p_payload, saved)
  on conflict (id) do update set payload = excluded.payload, updated_at = excluded.updated_at;
  return saved;
end;
$$;

revoke all on function public.sl_vault_get(text) from public;
revoke all on function public.sl_vault_put(text, text) from public;
grant execute on function public.sl_vault_get(text) to anon, authenticated;
grant execute on function public.sl_vault_put(text, text) to anon, authenticated;
