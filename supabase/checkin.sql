-- ASRA holiday party check in (shared list, no sign in)
create table if not exists public.holiday_checkins (
  pid text primary key,
  arrived_at timestamptz,
  walk boolean default false,
  first text, last text, company text,
  updated_at timestamptz default now()
);
alter table public.holiday_checkins enable row level security;
drop policy if exists ci_read on public.holiday_checkins;
drop policy if exists ci_ins on public.holiday_checkins;
drop policy if exists ci_upd on public.holiday_checkins;
create policy ci_read on public.holiday_checkins for select to anon, authenticated using (true);
create policy ci_ins on public.holiday_checkins for insert to anon, authenticated with check (true);
create policy ci_upd on public.holiday_checkins for update to anon, authenticated using (true) with check (true);
grant select, insert, update on public.holiday_checkins to anon, authenticated;
