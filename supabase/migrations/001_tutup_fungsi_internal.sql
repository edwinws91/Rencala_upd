-- Menutup akses langsung ke fungsi yang tidak dipanggil oleh kode web Rencala.
-- Fungsi TIDAK dihapus. Fungsi lain (SECURITY DEFINER) tetap bisa memanggilnya,
-- dan service_role (Edge Function) tetap punya akses.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in (
         'rc_purge_project','rc_payload','ac_payload','rc_audit','ac_audit',
         '_rc_cleanup_old_logs','_rc_grant_project_access',
         'email_action_create_for_request','rc_pw_gate','rc_guard','rc_hash','ac_hash',
         'proj_delete','proj_save','set_project_password','verify_project_password','_pw_ok',
         'proj_public_get','proj_public_list','proj_open_code','proj_set_visibility',
         'proj_code_create','proj_code_list','proj_code_revoke','proj_access_overview')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;

-- Cek hasil: semua baris harus false, false
select p.proname,
       has_function_privilege('anon', p.oid, 'execute')          as anon_bisa,
       has_function_privilege('authenticated', p.oid, 'execute') as login_bisa
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in (
     'rc_purge_project','rc_payload','ac_payload','rc_audit','ac_audit',
     '_rc_cleanup_old_logs','_rc_grant_project_access',
     'email_action_create_for_request','rc_pw_gate','rc_guard','rc_hash','ac_hash',
     'proj_delete','proj_save','set_project_password','verify_project_password','_pw_ok',
     'proj_public_get','proj_public_list','proj_open_code','proj_set_visibility',
     'proj_code_create','proj_code_list','proj_code_revoke','proj_access_overview')
 order by 1;
