-- ASRA Member Forum, social style feed with collapsible reply chains. Run once in the Supabase SQL editor.
create table if not exists public.forum_messages (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.forum_messages(id) on delete cascade,
  body text not null,
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  created_at timestamptz not null default now()
);
create index if not exists forum_messages_parent on public.forum_messages(parent_id);
create table if not exists public.forum_likes (
  message_id uuid not null references public.forum_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
alter table public.forum_messages enable row level security;
alter table public.forum_likes enable row level security;
create policy "anyone can read messages" on public.forum_messages for select using (true);
create policy "members can post" on public.forum_messages for insert to authenticated with check (author_id = auth.uid());
create policy "authors can delete own messages" on public.forum_messages for delete to authenticated using (author_id = auth.uid());
create policy "anyone can read likes" on public.forum_likes for select using (true);
create policy "members can like" on public.forum_likes for insert to authenticated with check (user_id = auth.uid());
create policy "members can unlike" on public.forum_likes for delete to authenticated using (user_id = auth.uid());

-- Photos shared in posts
insert into storage.buckets (id, name, public) values ('forum-images', 'forum-images', true) on conflict (id) do nothing;
create policy "anyone can view forum photos" on storage.objects for select using (bucket_id = 'forum-images');
create policy "members can upload forum photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'forum-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- The original welcome thread
insert into public.forum_messages (id, parent_id, body, author_name, created_at) values
 ('00000000-0000-4000-8000-000000000001', null, '<p><strong>Hello fellow ASRA Members!</strong></p><p>Introducing our Member Forum – a dedicated space for industry professionals to connect, share insights, and collaborate. Engage in discussions, ask questions, and exchange ideas with fellow members to stay informed and strengthen your network. Join the conversation today!</p>', 'asrassociation@outlook.com', now() - interval '380 days'),
 ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '<p>Great feature Jamie! A wonderful way to share ideas, job openings, etc.</p>', 'Kathleen Russo', now() - interval '379 days'),
 ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '<p>Thanks Kathleen. It’s great to have a place where ASRA members can come and collaborate!</p>', 'asrassociation@outlook.com', now() - interval '379 days' + interval '1 hour')
on conflict (id) do nothing;

-- Member link click tracking (outbound clicks from line pages, glossary and directory)
create table if not exists public.link_clicks (
  id bigint generated always as identity primary key,
  clicked_at timestamptz not null default now(),
  member text not null,
  line text,
  page text,
  url text
);
alter table public.link_clicks enable row level security;
drop policy if exists "anyone can record a click" on public.link_clicks;
create policy "anyone can record a click" on public.link_clicks for insert to anon with check (true);
-- Monthly summary: run in the SQL editor. Reads need the service role, so visitors cannot see it.
create or replace view public.monthly_clicks as
  select date_trunc('month', clicked_at) as month, member, line, page, count(*) as clicks
  from public.link_clicks group by 1,2,3,4 order by 1 desc, 5 desc;

-- Company shown next to a poster's name, and editing of your own posts
alter table public.forum_messages add column if not exists author_company text;
alter table public.forum_messages add column if not exists edited_at timestamptz;
drop policy if exists "authors can edit own messages" on public.forum_messages;
create policy "authors can edit own messages" on public.forum_messages for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());

-- Member profiles. Contact details are only readable through the view, and only when the member opted in.
create table if not exists public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text, company text, role_title text, expertise text, bio text, linkedin text,
  share_email boolean not null default false, contact_email text,
  share_phone boolean not null default false, phone text,
  updated_at timestamptz not null default now()
);
alter table public.member_profiles enable row level security;
drop policy if exists "own profile read" on public.member_profiles;
drop policy if exists "own profile insert" on public.member_profiles;
drop policy if exists "own profile update" on public.member_profiles;
create policy "own profile read" on public.member_profiles for select to authenticated using (user_id = auth.uid());
create policy "own profile insert" on public.member_profiles for insert to authenticated with check (user_id = auth.uid());
create policy "own profile update" on public.member_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create or replace view public.member_profiles_public as
  select user_id, display_name, company, role_title, expertise, bio, linkedin,
    case when share_email then contact_email end as email,
    case when share_phone then phone end as phone, updated_at
  from public.member_profiles;
revoke all on public.member_profiles_public from anon;
grant select on public.member_profiles_public to authenticated;

-- Profile checkboxes: member type, products and skills, used by the Member Directory search
alter table public.member_profiles add column if not exists member_types text[] not null default '{}';
alter table public.member_profiles add column if not exists products text[] not null default '{}';
alter table public.member_profiles add column if not exists skills text[] not null default '{}';
drop view if exists public.member_profiles_public;
create view public.member_profiles_public as
  select user_id, display_name, company, role_title, expertise, bio, linkedin,
    case when share_email then contact_email end as email,
    case when share_phone then phone end as phone, updated_at, member_types, products, skills
  from public.member_profiles;
revoke all on public.member_profiles_public from anon;
grant select on public.member_profiles_public to authenticated;

-- Website on the profile
alter table public.member_profiles add column if not exists website text;
drop view if exists public.member_profiles_public;
create view public.member_profiles_public as
  select user_id, display_name, company, role_title, expertise, bio, linkedin, website,
    case when share_email then contact_email end as email,
    case when share_phone then phone end as phone, updated_at, member_types, products, skills
  from public.member_profiles;
revoke all on public.member_profiles_public from anon;
grant select on public.member_profiles_public to authenticated;

-- Profile photos
alter table public.member_profiles add column if not exists avatar_url text;
drop view if exists public.member_profiles_public;
create view public.member_profiles_public as
  select user_id, display_name, company, role_title, expertise, bio, linkedin, website, avatar_url,
    case when share_email then contact_email end as email,
    case when share_phone then phone end as phone, updated_at, member_types, products, skills
  from public.member_profiles;
revoke all on public.member_profiles_public from anon;
grant select on public.member_profiles_public to authenticated;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
drop policy if exists "anyone can view avatars" on storage.objects;
drop policy if exists "members can upload own avatar" on storage.objects;
drop policy if exists "members can delete own avatar" on storage.objects;
create policy "anyone can view avatars" on storage.objects for select using (bucket_id = 'avatars');
create policy "members can upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "members can delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Membership applications from the Join page (read and written only by the desk-mail function)
create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  name text not null, email text not null, company text not null,
  title text, role_type text, lines text, cities text, note text,
  status text not null default 'pending',
  created_at timestamptz not null default now(), decided_at timestamptz
);
alter table public.join_requests enable row level security;

-- Forum reactions: one reaction per person per post, stored as the emoji. Run once in the Supabase SQL editor.
alter table public.forum_likes add column if not exists reaction text not null default '👍';
alter table public.forum_likes drop constraint if exists forum_likes_reaction_len;
alter table public.forum_likes add constraint forum_likes_reaction_len check (char_length(reaction) between 1 and 16);
drop policy if exists "members can change reaction" on public.forum_likes;
create policy "members can change reaction" on public.forum_likes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- News discussions: a forum thread can be about a news article. Threads about articles are members only. Run once in the Supabase SQL editor.
alter table public.forum_messages add column if not exists article_url text;
alter table public.forum_messages add column if not exists article_title text;
alter table public.forum_messages add column if not exists article_src text;
alter table public.forum_messages add column if not exists article_date date;
alter table public.forum_messages add column if not exists news boolean not null default false;
create unique index if not exists forum_messages_article_url on public.forum_messages(article_url) where article_url is not null;
create or replace function public.forum_news_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    new.news := old.news; new.article_url := old.article_url; new.article_title := old.article_title; new.article_src := old.article_src; new.article_date := old.article_date;
    return new;
  end if;
  if new.article_url is not null and new.article_url !~ '^https?://' then new.article_url := null; end if;
  if new.article_url is null then new.article_title := null; new.article_src := null; new.article_date := null; end if;
  new.news := (new.article_url is not null) or coalesce((select m.news from public.forum_messages m where m.id = new.parent_id), false);
  return new;
end $$;
drop trigger if exists forum_news_guard on public.forum_messages;
create trigger forum_news_guard before insert or update on public.forum_messages for each row execute function public.forum_news_guard();
drop policy if exists "anyone can read messages" on public.forum_messages;
drop policy if exists "read messages" on public.forum_messages;
create policy "read messages" on public.forum_messages for select using (not news or auth.uid() is not null);
create or replace function public.news_threads() returns table(article_url text, id uuid, replies bigint) language sql security definer set search_path = public stable as $$
  with recursive t as (select m.id as root, m.id as cur from public.forum_messages m where m.article_url is not null
    union all select t.root, c.id from t join public.forum_messages c on c.parent_id = t.cur)
  select r.article_url, r.id, (select count(*) from t where t.root = r.id and t.cur <> r.id) from public.forum_messages r where r.article_url is not null;
$$;
revoke all on function public.news_threads() from public;
grant execute on function public.news_threads() to authenticated;

-- Open to badges on member profiles: Open to consult, Open to network, Open to work. Run once in the Supabase SQL editor.
alter table public.member_profiles add column if not exists open_to text[] not null default '{}';
drop view if exists public.member_profiles_public;
create view public.member_profiles_public as
  select user_id, display_name, company, role_title, expertise, bio, linkedin, website, avatar_url,
    case when share_email then contact_email end as email,
    case when share_phone then phone end as phone, updated_at, member_types, products, skills, open_to
  from public.member_profiles;
revoke all on public.member_profiles_public from anon;
grant select on public.member_profiles_public to authenticated;

-- Members can leave the Member Directory. Run once in the Supabase SQL editor.
alter table public.member_profiles add column if not exists show_in_directory boolean not null default true;
drop view if exists public.member_profiles_public;
create view public.member_profiles_public as
  select user_id, display_name, company, role_title, expertise, bio, linkedin, website, avatar_url,
    case when share_email then contact_email end as email,
    case when share_phone then phone end as phone, updated_at, member_types, products, skills, open_to, show_in_directory
  from public.member_profiles;
revoke all on public.member_profiles_public from anon;
grant select on public.member_profiles_public to authenticated;

-- U.S. Insurance Department Contacts (data collected monthly from the NAIC). Run once in the Supabase SQL editor.
-- Replace __REFRESH_SECRET__ with a long random string before running, and keep that string out of the repository.
create table if not exists public.insurance_departments (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated date not null default current_date,
  checked timestamptz not null default now()
);
alter table public.insurance_departments enable row level security;
drop policy if exists "members read insurance departments" on public.insurance_departments;
create policy "members read insurance departments" on public.insurance_departments for select to authenticated using (true);
revoke all on public.insurance_departments from anon;
grant select on public.insurance_departments to authenticated;

create or replace function public.refresh_insurance_departments(p_secret text, p_states jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare n int; bad int; same boolean; cur jsonb;
begin
  if p_secret is distinct from '__REFRESH_SECRET__' then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_states) <> 'array' then raise exception 'bad data'; end if;
  n := jsonb_array_length(p_states);
  select count(*) into bad from jsonb_array_elements(p_states) e
    where coalesce(e->>'state','') = '' or coalesce(e->>'commissioner','') = '' or coalesce(e->>'phone','') = '';
  if n < 54 or bad > 3 then raise exception 'incomplete data: % jurisdictions, % incomplete', n, bad; end if;
  select data into cur from public.insurance_departments where id = 1;
  same := cur is not distinct from p_states;
  insert into public.insurance_departments (id, data, updated, checked) values (1, p_states, current_date, now())
  on conflict (id) do update set data = excluded.data, checked = now(),
    updated = case when same then public.insurance_departments.updated else current_date end;
  return case when same then 'No changes' else 'Updated' end;
end $$;
revoke all on function public.refresh_insurance_departments(text, jsonb) from public;
grant execute on function public.refresh_insurance_departments(text, jsonb) to anon, authenticated;

-- complaint_links(): public, read only list of each department's complaint page for the insurance complaint map on the How to Manage an Insurance Complaint page.
-- Verified corrections live in assets/complaint-overrides.js and are applied in the browser so the monthly NAIC refresh cannot undo them.
-- (The function body is stored in the Supabase project; see the SQL editor history for the current definition.)

-- Open to mentor badge needs no change (it is one more value in open_to).
-- Years of A&H experience, optional, on member profiles. Run once in the Supabase SQL editor.
alter table public.member_profiles add column if not exists ah_years smallint check (ah_years is null or (ah_years >= 0 and ah_years <= 70));
drop view if exists public.member_profiles_public;
create view public.member_profiles_public as
  select user_id, display_name, company, role_title, expertise, bio, linkedin, website, avatar_url,
    case when share_email then contact_email end as email,
    case when share_phone then phone end as phone, updated_at, member_types, products, skills, open_to, show_in_directory, ah_years
  from public.member_profiles;
revoke all on public.member_profiles_public from anon;
grant select on public.member_profiles_public to authenticated;
