-- ASRA Board Desk backup. Run once in the Supabase SQL editor. Only the Master Admin can call it.
create or replace function public.backup_export() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb := '{}'::jsonb; t record; j jsonb;
begin
  if public.desk_role() is distinct from 'admin' then raise exception 'Master Admin only'; end if;
  for t in select tablename from pg_tables where schemaname = 'public' order by tablename loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t.tablename) into j;
    r := r || jsonb_build_object(t.tablename, j);
  end loop;
  r := r || jsonb_build_object('auth_users', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'email',email,'created_at',created_at,'last_sign_in_at',last_sign_in_at,'user_metadata',raw_user_meta_data)), '[]'::jsonb) from auth.users));
  r := r || jsonb_build_object('storage_file_list', (select coalesce(jsonb_agg(jsonb_build_object('bucket',bucket_id,'name',name,'bytes',(metadata->>'size')::bigint,'created_at',created_at)), '[]'::jsonb) from storage.objects));
  return jsonb_build_object('format','asra-supabase-backup','exported_at',now(),'tables',r);
end $$;
revoke all on function public.backup_export() from public;
grant execute on function public.backup_export() to authenticated;
