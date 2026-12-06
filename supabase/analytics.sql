-- ASRA website analytics. Run once in the Supabase SQL editor.
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  viewed_at timestamptz not null default now(),
  path text not null check (length(path) <= 300),
  referrer text check (referrer is null or length(referrer) <= 200),
  visitor_id text check (visitor_id is null or length(visitor_id) <= 60),
  member_email text check (member_email is null or length(member_email) <= 200),
  device text check (device is null or length(device) <= 20),
  tz text check (tz is null or length(tz) <= 60),
  lang text check (lang is null or length(lang) <= 20)
);
create index if not exists page_views_viewed_at_idx on public.page_views (viewed_at desc);
alter table public.page_views enable row level security;
drop policy if exists "site can record a view" on public.page_views;
create policy "site can record a view" on public.page_views for insert to anon, authenticated with check (true);
-- No select policy on purpose: the board reads only through analytics_summary below.

create or replace function public.analytics_summary(days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d int := least(greatest(coalesce(days,30),1),730); since timestamptz; r jsonb;
begin
  if public.desk_role() is null then raise exception 'Board members only'; end if;
  since := (date_trunc('day', now() at time zone 'America/New_York') - ((d-1) || ' days')::interval) at time zone 'America/New_York';
  select jsonb_build_object(
    'since', since,
    'totals', (select jsonb_build_object('views',count(*),'visitors',count(distinct visitor_id),'members',count(distinct lower(member_email))) from page_views where viewed_at >= since),
    'new_visitors', (select count(*) from (select visitor_id from page_views where visitor_id is not null group by visitor_id having min(viewed_at) >= since) x),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('d',day,'views',v,'visitors',u) order by day) from (
        select to_char(g.day,'YYYY-MM-DD') as day, coalesce(c.v,0) as v, coalesce(c.u,0) as u
        from generate_series((since at time zone 'America/New_York')::date, (now() at time zone 'America/New_York')::date, interval '1 day') as g(day)
        left join (select (viewed_at at time zone 'America/New_York')::date as dd, count(*) v, count(distinct visitor_id) u from page_views where viewed_at >= since group by 1) c on c.dd = g.day::date
      ) t), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(x) from (select path, count(*) views, count(distinct visitor_id) visitors from page_views where viewed_at >= since group by path order by count(*) desc limit 25) x), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(x) from (select coalesce(nullif(referrer,''),'Direct or unknown') source, count(*) views, count(distinct visitor_id) visitors from page_views where viewed_at >= since and (referrer is null or referrer = '' or referrer !~* 'asrassociation\.com') group by 1 order by count(*) desc limit 15) x), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(x) from (select coalesce(device,'unknown') device, count(*) views from page_views where viewed_at >= since group by 1 order by 2 desc) x), '[]'::jsonb),
    'regions', coalesce((select jsonb_agg(x) from (select coalesce(tz,'unknown') tz, count(*) views, count(distinct visitor_id) visitors from page_views where viewed_at >= since group by 1 order by 2 desc limit 15) x), '[]'::jsonb),
    'members', coalesce((select jsonb_agg(x) from (select lower(member_email) email, count(*) views, count(distinct path) pages, max(viewed_at) last_seen from page_views where viewed_at >= since and member_email is not null group by 1 order by 2 desc limit 50) x), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(x) from (select viewed_at, lower(member_email) email, path from page_views where viewed_at >= since and member_email is not null order by viewed_at desc limit 40) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.analytics_summary(int) from public;
grant execute on function public.analytics_summary(int) to authenticated;
