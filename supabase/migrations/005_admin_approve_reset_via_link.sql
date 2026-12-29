-- Persetujuan manual Admin melepas status "editor dari link". Jalankan sekali di Supabase SQL Editor (aman jika diulang).
begin;

create or replace function public.admin_editor_decide(p_project text, p_user uuid, p_status text, p_note text default null::text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  n int;
begin
  if not public.rc_is_admin() then
    raise exception 'rc_forbidden: bukan admin' using errcode = '42501';
  end if;
  if p_status not in ('approved','rejected','revoked','pending') then
    return jsonb_build_object('ok', false, 'err', 'status');
  end if;

  update public.project_editors
     set status     = p_status,
         via_link   = case when p_status = 'approved' then null else via_link end,
         decided_by = auth.uid(),
         decided_at = now(),
         note       = p_note
   where project_id = p_project and user_id = p_user;
  get diagnostics n = row_count;
  if n = 0 then
    return jsonb_build_object('ok', false, 'err', 'notfound');
  end if;

  insert into public.admin_audit_logs (actor_id, action, project_id, details)
  values (auth.uid(), 'editor_' || p_status, p_project,
          jsonb_build_object('target_user', p_user, 'note', p_note));

  return jsonb_build_object('ok', true);
end;
$function$;

-- Perbaiki data lama: editor dari link yang sudah pernah disetujui manual oleh Admin
update public.project_editors e
   set via_link = null
 where e.via_link is not null and e.status = 'approved'
   and exists (select 1 from public.admin_audit_logs a
                where a.action = 'editor_approved' and a.project_id = e.project_id
                  and a.details->>'target_user' = e.user_id::text);

commit;
