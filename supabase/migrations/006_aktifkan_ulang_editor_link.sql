-- "Aktifkan ulang" link Editor mengembalikan editor yang dicabut bersama link itu.
-- Editor yang dicabut satu per satu oleh Admin tetap dicabut. Jalankan sekali di SQL Editor.
begin;

create or replace function public.admin_share_revoke(
  p_id uuid, p_restore boolean default false, p_revoke_editors boolean default true)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare v_at timestamptz;
begin
  if not public._rc_share_is_admin() then
    raise exception 'Akses ditolak: hanya Admin.' using errcode = '42501';
  end if;
  select revoked_at into v_at from public.rc_share_links where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'err', 'not_found'); end if;

  if p_restore then
    update public.rc_share_links set revoked_at = null where id = p_id;
    -- waktu yang sama persis = dicabut dalam transaksi pencabutan link
    update public.project_editors set status = 'approved', decided_by = auth.uid(), decided_at = now()
     where via_link = p_id and status = 'revoked' and decided_at = v_at;
  else
    update public.rc_share_links set revoked_at = coalesce(revoked_at, now()) where id = p_id;
    if p_revoke_editors then
      update public.project_editors set status = 'revoked', decided_by = auth.uid(), decided_at = now()
       where via_link = p_id and status = 'approved';
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

notify pgrst, 'reload schema';
commit;
