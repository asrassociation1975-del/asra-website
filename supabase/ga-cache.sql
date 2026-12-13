-- ASRA Board Desk: saved Google Analytics results for the desk-ga Edge Function.
-- Run once in the Supabase SQL editor. Holds summary numbers only (no visitor details).
-- Row level security is on with no policies, so only the Edge Function (service role) can read or write it.
create table if not exists public.ga_cache (
  days int primary key check (days in (7, 30, 90, 365)),
  data jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table public.ga_cache enable row level security;
revoke all on public.ga_cache from anon, authenticated;
