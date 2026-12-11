-- ASRA website analytics, part 2: actions on the page (clicks, downloads, searches, filters, forms, time and scroll).
-- Run once in the Supabase SQL editor, after analytics.sql. Safe to run again.
create table if not exists public.site_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('outbound','download','contact','search','filter','form','tour','engage')),
  label text check (label is null or length(label) <= 200),
  target text check (target is null or length(target) <= 300),
  path text not null check (length(path) <= 300),
  visitor_id text check (visitor_id is null or length(visitor_id) <= 60),
  member_email text check (member_email is null or length(member_email) <= 200),
  secs int check (secs is null or (secs >= 0 and secs <= 7200)),
  scroll int check (scroll is null or (scroll >= 0 and scroll <= 100))
);
create index if not exists site_events_at_idx on public.site_events (at desc);
create index if not exists site_events_kind_at_idx on public.site_events (kind, at desc);
alter table public.site_events enable row level security;
drop policy if exists "site can record an event" on public.site_events;
create policy "site can record an event" on public.site_events for insert to anon, authenticated with check (true);
-- No select policy on purpose: the board reads only through analytics_events below.

create or replace function public.analytics_events(days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d int := least(greatest(coalesce(days,30),1),730); since timestamptz; r jsonb;
begin
  if public.desk_role() is null then raise exception 'Board members only'; end if;
  since := (date_trunc('day', now() at time zone 'America/New_York') - ((d-1) || ' days')::interval) at time zone 'America/New_York';
  select jsonb_build_object(
    'totals', (select jsonb_build_object(
        'outbound', count(*) filter (where kind='outbound'),
        'downloads', count(*) filter (where kind='download'),
        'contacts', count(*) filter (where kind='contact'),
        'searches', count(*) filter (where kind='search'),
        'forms', count(*) filter (where kind='form'),
        'avg_secs', coalesce(round(avg(secs) filter (where kind='engage')),0),
        'avg_scroll', coalesce(round(avg(scroll) filter (where kind='engage')),0)
      ) from site_events where at >= since),
    'outbound', coalesce((select jsonb_agg(x) from (select regexp_replace(regexp_replace(target,'^https?://(www\.)?',''),'/.*$','') site, count(*) clicks, count(distinct visitor_id) visitors, (array_agg(path order by at desc))[1] last_from from site_events where at >= since and kind='outbound' group by 1 order by 2 desc limit 30) x), '[]'::jsonb),
    'downloads', coalesce((select jsonb_agg(x) from (select coalesce(label,target) item, count(*) clicks, count(distinct visitor_id) visitors from site_events where at >= since and kind='download' group by 1 order by 2 desc limit 25) x), '[]'::jsonb),
    'contacts', coalesce((select jsonb_agg(x) from (select target, count(*) clicks, (array_agg(path order by at desc))[1] last_from from site_events where at >= since and kind='contact' group by 1 order by 2 desc limit 25) x), '[]'::jsonb),
    'searches', coalesce((select jsonb_agg(x) from (select lower(label) term, count(*) times, (array_agg(path order by at desc))[1] page from site_events where at >= since and kind='search' and label is not null group by 1 order by 2 desc limit 40) x), '[]'::jsonb),
    'filters', coalesce((select jsonb_agg(x) from (select path page, label choice, count(*) times from site_events where at >= since and kind='filter' and label is not null group by 1,2 order by 3 desc limit 40) x), '[]'::jsonb),
    'forms', coalesce((select jsonb_agg(x) from (select label form, path page, count(*) submits from site_events where at >= since and kind='form' group by 1,2 order by 3 desc limit 25) x), '[]'::jsonb),
    'tours', (select count(*) from site_events where at >= since and kind='tour'),
    'engagement', coalesce((select jsonb_agg(x) from (select path page, count(*) visits, round(avg(secs)) avg_secs, round(avg(scroll)) avg_scroll from site_events where at >= since and kind='engage' group by 1 order by 2 desc limit 30) x), '[]'::jsonb),
    'member_actions', coalesce((select jsonb_agg(x) from (select at, lower(member_email) email, kind, coalesce(label,target) what, path from site_events where at >= since and member_email is not null and kind <> 'engage' order by at desc limit 50) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke all on function public.analytics_events(int) from public;
grant execute on function public.analytics_events(int) to authenticated;
