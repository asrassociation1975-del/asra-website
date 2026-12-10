-- ASRA Board Desk. Run this once in the Supabase SQL editor (same project as the Fino’s Member Forum).
-- Before running, change YOUR EMAIL near the bottom to the email you will sign in with as Master Admin.

create table if not exists public.board_members (
  email text primary key,
  role text not null default 'viewer' check (role in ('admin','viewer')),
  name text,
  status text not null default 'invited' check (status in ('invited','active','paused')),
  invited_at timestamptz not null default now()
);

create table if not exists public.desk_docs (
  collection text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

alter table public.board_members enable row level security;
alter table public.desk_docs enable row level security;

-- Who is signed in, and what can they do: 'admin', 'viewer', or nothing.
create or replace function public.desk_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.board_members
  where lower(email) = lower(auth.jwt() ->> 'email') and status <> 'paused'
  limit 1
$$;
revoke all on function public.desk_role() from public;
grant execute on function public.desk_role() to authenticated;

drop policy if exists "board can read desk data" on public.desk_docs;
drop policy if exists "admin can add desk data" on public.desk_docs;
drop policy if exists "admin can change desk data" on public.desk_docs;
drop policy if exists "admin can delete desk data" on public.desk_docs;
create policy "board can read desk data" on public.desk_docs for select to authenticated using (public.desk_role() is not null);
create policy "admin can add desk data" on public.desk_docs for insert to authenticated with check (public.desk_role() = 'admin');
create policy "admin can change desk data" on public.desk_docs for update to authenticated using (public.desk_role() = 'admin') with check (public.desk_role() = 'admin');
create policy "admin can delete desk data" on public.desk_docs for delete to authenticated using (public.desk_role() = 'admin');
-- board_members has no policies on purpose: only the mail function (service role) reads or changes it.

-- Live updates
do $$ begin
  alter publication supabase_realtime add table public.desk_docs;
exception when duplicate_object then null; end $$;

-- The Master Admin. Change the email, then run.
insert into public.board_members (email, role, name, status)
values ('YOUR EMAIL', 'admin', 'Jamie Landsman', 'active')
on conflict (email) do update set role = 'admin', status = 'active';
