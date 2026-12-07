-- ASRA member directory: give everyone a basic profile (name and company) the first time they sign in,
-- so they appear in the Member Directory even before they fill in the full profile. Run once in the Supabase SQL editor.
-- Name and company come from the Contacts list, then the invite, then the name they typed. Their own edits always replace these.
create or replace function public.basic_profile_for(p_id uuid, p_email text, p_meta jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare nm text; co text; em text := lower(coalesce(p_email, ''));
begin
  if p_id is null or em = '' then return; end if;
  select nullif(trim(d.data->>'name'), ''), nullif(trim(d.data->>'company'), '') into nm, co
    from public.desk_docs d
    where d.collection = 'contacts'
      and (lower(d.data->>'email') = em
        or exists (select 1 from jsonb_array_elements(coalesce(d.data->'moreEmails', '[]'::jsonb)) m where lower(m->>'value') = em))
    order by d.updated_at desc limit 1;
  if nm is null then
    select nullif(trim(d.data->>'name'), '') into nm from public.desk_docs d where d.collection = 'memberInvites' and d.id = em;
  end if;
  if nm is null then nm := nullif(trim(coalesce(p_meta->>'full_name', '')), ''); end if;
  insert into public.member_profiles (user_id, display_name, company) values (p_id, coalesce(nm, 'Member'), co) on conflict (user_id) do nothing;
end $$;
revoke all on function public.basic_profile_for(uuid, text, jsonb) from public;

create or replace function public.trg_basic_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.last_sign_in_at is not null then
    begin perform public.basic_profile_for(new.id, new.email, new.raw_user_meta_data);
    exception when others then null;
    end;
  end if;
  return new;
end $$;
drop trigger if exists asra_basic_profile on auth.users;
create trigger asra_basic_profile after insert or update of last_sign_in_at on auth.users
  for each row execute function public.trg_basic_profile();

-- Fill in everyone who has already signed in
select public.basic_profile_for(id, email, raw_user_meta_data) from auth.users where last_sign_in_at is not null;
