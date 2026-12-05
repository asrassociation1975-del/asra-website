-- ASRA Board Desk File Room. Run once in the Supabase SQL editor, AFTER desk.sql.
-- Creates the folder, document, tag and activity tables, the access rules, and a private storage bucket.

-- Email permission: the Master Admin can tick other board members who may send mail from the ASRA Gmail account.
alter table public.board_members add column if not exists can_email boolean not null default false;

create or replace function public.desk_can_email() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (role = 'admin' or can_email) from public.board_members
    where lower(email) = lower(auth.jwt() ->> 'email') and status <> 'paused' limit 1), false)
$$;
revoke all on function public.desk_can_email() from public;
grant execute on function public.desk_can_email() to authenticated;

create table if not exists public.fr_folders (
  id text primary key,
  name text not null,
  system text check (system in ('notes','unsorted')),
  restricted boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists fr_folders_name_unique on public.fr_folders (lower(name));

create table if not exists public.fr_folder_access (
  folder_id text not null references public.fr_folders(id) on delete cascade,
  email text not null,
  primary key (folder_id, email)
);

create table if not exists public.fr_tags (
  id text primary key,
  name text not null,
  kind text not null default 'text' check (kind in ('text','choice','amount','date','yesno')),
  options jsonb not null default '[]'::jsonb
);

create table if not exists public.fr_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

create table if not exists public.fr_docs (
  id text primary key,
  folder_id text not null references public.fr_folders(id),
  kind text not null default 'doc' check (kind in ('doc','note')),
  note_type text,
  title text not null default '',
  description text not null default '',
  url text not null default '',
  storage_path text,
  file_name text,
  file_size bigint,
  tags jsonb not null default '{}'::jsonb,
  event_id text,
  added_by_email text not null,
  added_by_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fr_docs_folder on public.fr_docs (folder_id);
create unique index if not exists fr_docs_path_unique on public.fr_docs (storage_path) where storage_path is not null;

create table if not exists public.fr_activity (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  who_email text not null,
  who_name text not null default '',
  action text not null,
  detail text not null default '',
  folder_id text
);
create index if not exists fr_activity_ts on public.fr_activity (ts desc);

alter table public.fr_folders enable row level security;
alter table public.fr_folder_access enable row level security;
alter table public.fr_tags enable row level security;
alter table public.fr_settings enable row level security;
alter table public.fr_docs enable row level security;
alter table public.fr_activity enable row level security;

-- Can the signed in person open this folder? Board members only; restricted folders need the Master Admin or a tick on the access list.
create or replace function public.fr_can_see(fid text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.desk_role() is not null and (
    public.desk_role() = 'admin'
    or exists (select 1 from public.fr_folders f where f.id = fid and not f.restricted)
    or exists (select 1 from public.fr_folder_access a where a.folder_id = fid and lower(a.email) = lower(auth.jwt() ->> 'email'))
  )
$$;
revoke all on function public.fr_can_see(text) from public;
grant execute on function public.fr_can_see(text) to authenticated;

-- Folders
drop policy if exists "fr folders read" on public.fr_folders;
drop policy if exists "fr folders admin write" on public.fr_folders;
create policy "fr folders read" on public.fr_folders for select to authenticated using (public.fr_can_see(id));
create policy "fr folders admin write" on public.fr_folders for all to authenticated using (public.desk_role() = 'admin') with check (public.desk_role() = 'admin');

-- Access list: only the Master Admin sees or changes it
drop policy if exists "fr access admin" on public.fr_folder_access;
create policy "fr access admin" on public.fr_folder_access for all to authenticated using (public.desk_role() = 'admin') with check (public.desk_role() = 'admin');

-- Tags and settings: every board member reads, the Master Admin changes
drop policy if exists "fr tags read" on public.fr_tags;
drop policy if exists "fr tags admin" on public.fr_tags;
create policy "fr tags read" on public.fr_tags for select to authenticated using (public.desk_role() is not null);
create policy "fr tags admin" on public.fr_tags for all to authenticated using (public.desk_role() = 'admin') with check (public.desk_role() = 'admin');
drop policy if exists "fr settings read" on public.fr_settings;
drop policy if exists "fr settings admin" on public.fr_settings;
create policy "fr settings read" on public.fr_settings for select to authenticated using (public.desk_role() is not null);
create policy "fr settings admin" on public.fr_settings for all to authenticated using (public.desk_role() = 'admin') with check (public.desk_role() = 'admin');

-- Documents and notes: anyone who can open the folder may add and edit; remove only your own, or anything as Master Admin
drop policy if exists "fr docs read" on public.fr_docs;
drop policy if exists "fr docs insert" on public.fr_docs;
drop policy if exists "fr docs update" on public.fr_docs;
drop policy if exists "fr docs delete" on public.fr_docs;
create policy "fr docs read" on public.fr_docs for select to authenticated using (public.fr_can_see(folder_id));
create policy "fr docs insert" on public.fr_docs for insert to authenticated
  with check (public.fr_can_see(folder_id) and lower(added_by_email) = lower(auth.jwt() ->> 'email'));
create policy "fr docs update" on public.fr_docs for update to authenticated
  using (public.fr_can_see(folder_id)) with check (public.fr_can_see(folder_id));
create policy "fr docs delete" on public.fr_docs for delete to authenticated
  using (public.fr_can_see(folder_id) and (public.desk_role() = 'admin' or lower(added_by_email) = lower(auth.jwt() ->> 'email')));

-- Recent activity: everyone reads what they are allowed to see; anyone adds entries under their own name
drop policy if exists "fr activity read" on public.fr_activity;
drop policy if exists "fr activity insert" on public.fr_activity;
create policy "fr activity read" on public.fr_activity for select to authenticated
  using (public.desk_role() is not null and (folder_id is null or public.fr_can_see(folder_id)));
create policy "fr activity insert" on public.fr_activity for insert to authenticated
  with check (public.desk_role() is not null and lower(who_email) = lower(auth.jwt() ->> 'email'));

-- Folders that always exist
insert into public.fr_folders (id, name, system, restricted) values
  ('notes', 'Notes and Activity', 'notes', false),
  ('unsorted', 'Unsorted', 'unsorted', false)
on conflict (id) do nothing;

-- Private storage bucket for uploaded files (50 MB per file)
insert into storage.buckets (id, name, public, file_size_limit)
values ('fileroom', 'fileroom', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

-- A file can be opened, added or removed only through a document row the person is allowed to see.
-- The app adds the document row first, then uploads, so the row exists when the upload happens.
drop policy if exists "fr files read" on storage.objects;
drop policy if exists "fr files insert" on storage.objects;
drop policy if exists "fr files delete" on storage.objects;
create policy "fr files read" on storage.objects for select to authenticated
  using (bucket_id = 'fileroom' and exists (select 1 from public.fr_docs d where d.storage_path = storage.objects.name and public.fr_can_see(d.folder_id)));
create policy "fr files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'fileroom' and exists (select 1 from public.fr_docs d where d.storage_path = storage.objects.name and public.fr_can_see(d.folder_id)));
create policy "fr files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'fileroom' and exists (select 1 from public.fr_docs d where d.storage_path = storage.objects.name and public.fr_can_see(d.folder_id) and (public.desk_role() = 'admin' or lower(d.added_by_email) = lower(auth.jwt() ->> 'email'))));
