-- ASRA Member Forum tables for Supabase. Run once in the Supabase SQL editor.
create table if not exists public.forum_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.forum_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.forum_posts(id) on delete cascade,
  body text not null,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  created_at timestamptz not null default now()
);
alter table public.forum_posts enable row level security;
alter table public.forum_replies enable row level security;
create policy "anyone can read posts" on public.forum_posts for select using (true);
create policy "members can post" on public.forum_posts for insert to authenticated with check (author_id = auth.uid());
create policy "authors can delete own posts" on public.forum_posts for delete to authenticated using (author_id = auth.uid());
create policy "anyone can read replies" on public.forum_replies for select using (true);
create policy "members can reply" on public.forum_replies for insert to authenticated with check (author_id = auth.uid());
create policy "authors can delete own replies" on public.forum_replies for delete to authenticated using (author_id = auth.uid());
