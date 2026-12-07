-- ASRA Board Desk pending invites helpers. Run once in the Supabase SQL editor.
-- invite_dates(): when each login was last invited, straight from Supabase, so the list never shows a blank date. Any board member.
-- invite_remove(email): deletes a login that never signed in (for a mistyped address). Master Admin only, never a board member.
create or replace function public.invite_dates() returns table(email text, invited_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if public.desk_role() is null then raise exception 'Board members only'; end if;
  return query select lower(u.email)::text, coalesce(u.invited_at, u.created_at) from auth.users u where u.email is not null;
end $$;
revoke all on function public.invite_dates() from public;
grant execute on function public.invite_dates() to authenticated;

create or replace function public.invite_remove(p_email text) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if public.desk_role() is distinct from 'admin' then raise exception 'Master Admin only'; end if;
  if exists (select 1 from public.board_members b where lower(b.email) = lower(p_email)) then raise exception 'That person is on the board list. Remove them there.'; end if;
  delete from auth.users where lower(auth.users.email) = lower(p_email) and last_sign_in_at is null;
  get diagnostics n = row_count;
  delete from public.desk_docs where collection = 'memberInvites' and id = lower(p_email);
  return n;
end $$;
revoke all on function public.invite_remove(text) from public;
grant execute on function public.invite_remove(text) to authenticated;
