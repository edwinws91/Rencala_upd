-- Link share Viewer / Editor. Jalankan sekali di Supabase SQL Editor (aman jika diulang).
begin;

alter table public.rc_share_links
  add column if not exists role text not null default 'viewer',
  add column if not exists max_uses integer not null default 1;
alter table public.project_editors
  add column if not exists via_link uuid;   -- terisi jika akses didapat dari link

alter table public.rc_share_links drop constraint if exists rc_share_links_role_chk;
alter table public.rc_share_links add constraint rc_share_links_role_chk
  check (role in ('viewer','editor') and max_uses between 1 and 50
         and (role = 'viewer' or expires_at is not null));

-- Editor dari link: tidak boleh kelola template maupun fungsi "manage"
create or replace function public._rc_can_manage_templates()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select auth.uid() is not null and (public.rc_is_admin() or exists (
    select 1 from public.project_editors
     where user_id = auth.uid() and status = 'approved'
       and not coalesce(is_creator, false) and via_link is null));
$$;

create or replace function public.rc_can_manage(p_id text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.rc_is_admin() or exists (
    select 1 from public.project_editors
     where project_id = p_id and user_id = auth.uid() and status = 'approved' and via_link is null);
$$;

-- Buat link
drop function if exists public.admin_share_create(text,text,text,integer);
create or replace function public.admin_share_create(
  p_project text, p_label text default 'Link share', p_default_tab text default 'timeline',
  p_expires_days integer default 30, p_role text default 'viewer', p_max_uses integer default 1)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare
  v_pid text := btrim(coalesce(p_project,''));
  v_tab text := lower(btrim(coalesce(p_default_tab,'timeline')));
  v_role text := lower(btrim(coalesce(p_role,'viewer')));
  v_days integer := p_expires_days;
  v_row public.rc_share_links;
begin
  if not public._rc_share_is_admin() then
    raise exception 'Akses ditolak: hanya Admin.' using errcode = '42501';
  end if;
  if v_pid = '' or left(v_pid,2) = '__' then
    return jsonb_build_object('ok', false, 'err', 'invalid_project');
  end if;
  if v_role not in ('viewer','editor') then
    return jsonb_build_object('ok', false, 'err', 'invalid_role');
  end if;
  if v_tab not in ('dash','timeline','board','risk') then v_tab := 'timeline'; end if;
  if v_role = 'editor' then            -- wajib ada batas: default 7, maksimal 30 hari
    v_days := least(case when coalesce(v_days,0) <= 0 then 7 else v_days end, 30);
  end if;

  insert into public.rc_share_links (project_id, token, label, default_tab, expires_at, created_by, role, max_uses)
  values (v_pid,
    replace(gen_random_uuid()::text,'-','') || left(replace(gen_random_uuid()::text,'-',''),16),
    left(coalesce(nullif(btrim(p_label),''),'Link share'),60), v_tab,
    case when v_days > 0 then now() + make_interval(days => least(v_days,3650)) end,
    auth.uid(), v_role, least(greatest(coalesce(p_max_uses,1),1),50))
  returning * into v_row;

  return jsonb_build_object('ok', true,
    'link', to_jsonb(v_row) || jsonb_build_object('status','active','used',0));
end $$;

-- Daftar link + jenis akses + jumlah pemakai
create or replace function public.admin_share_list(p_project text)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare v_res jsonb;
begin
  if not public._rc_share_is_admin() then
    raise exception 'Akses ditolak: hanya Admin.' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(to_jsonb(l) || jsonb_build_object(
      'status', case when l.revoked_at is not null then 'revoked'
                     when l.expires_at <= now() then 'expired' else 'active' end,
      'used', (select count(*) from public.project_editors e where e.via_link = l.id)
    ) order by l.created_at desc), '[]'::jsonb)
    into v_res from public.rc_share_links l where l.project_id = btrim(p_project);
  return jsonb_build_object('ok', true, 'links', v_res);
end $$;

-- Cabut / hapus link: hak edit dari link itu ikut dicabut
drop function if exists public.admin_share_revoke(uuid,boolean);
create or replace function public.admin_share_revoke(
  p_id uuid, p_restore boolean default false, p_revoke_editors boolean default true)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
begin
  if not public._rc_share_is_admin() then
    raise exception 'Akses ditolak: hanya Admin.' using errcode = '42501';
  end if;
  update public.rc_share_links set revoked_at = case when p_restore then null else now() end where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'err', 'not_found'); end if;
  if not p_restore and p_revoke_editors then
    update public.project_editors set status = 'revoked', decided_by = auth.uid(), decided_at = now()
     where via_link = p_id and status = 'approved';
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_share_delete(p_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
begin
  if not public._rc_share_is_admin() then
    raise exception 'Akses ditolak: hanya Admin.' using errcode = '42501';
  end if;
  update public.project_editors set status = 'revoked', decided_by = auth.uid(), decided_at = now()
   where via_link = p_id and status = 'approved';
  delete from public.rc_share_links where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'err', 'not_found'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Buka link
drop function if exists public.share_redeem(text);
create or replace function public.share_redeem(p_token text, p_name text default null)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare
  v_tok text := btrim(coalesce(p_token,''));
  v_name text := btrim(coalesce(p_name,''));
  v_uid uuid := auth.uid();
  v_row public.rc_share_links;
  v_status text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'err', 'auth'); end if;
  if length(v_tok) not between 16 and 128 then return jsonb_build_object('ok', false, 'err', 'not_found'); end if;

  -- kunci baris link agar batas pemakai tidak bisa ditembus secara bersamaan
  select * into v_row from public.rc_share_links where token = v_tok for update;
  if not found then return jsonb_build_object('ok', false, 'err', 'not_found'); end if;
  if v_row.revoked_at is not null then return jsonb_build_object('ok', false, 'err', 'revoked'); end if;
  if v_row.expires_at <= now() then return jsonb_build_object('ok', false, 'err', 'expired'); end if;

  if v_row.role = 'editor' and not public.rc_is_admin() then
    select status into v_status from public.project_editors
     where project_id = v_row.project_id and user_id = v_uid;
    if v_status in ('rejected','revoked') then
      return jsonb_build_object('ok', false, 'err', 'denied');
    end if;
    if v_status is distinct from 'approved' then
      if (select count(*) from public.project_editors where via_link = v_row.id) >= v_row.max_uses then
        return jsonb_build_object('ok', false, 'err', 'full');
      end if;
      if char_length(v_name) not between 2 and 40 then
        return jsonb_build_object('ok', false, 'err', 'name', 'role', 'editor', 'label', v_row.label);
      end if;
      insert into public.project_editors
        (project_id, user_id, name, status, requested_at, decided_by, decided_at, is_creator, via_link)
      values (v_row.project_id, v_uid, v_name, 'approved', now(), v_row.created_by, now(), false, v_row.id)
      on conflict (project_id, user_id) do update
        set name = excluded.name, status = 'approved', decided_by = excluded.decided_by,
            decided_at = now(), via_link = excluded.via_link;
    end if;
  end if;

  update public.rc_share_links set open_count = open_count + 1, last_opened_at = now() where id = v_row.id;
  insert into public.rc_share_open_logs (link_id, project_id, viewer_uid)
  values (v_row.id, v_row.project_id, v_uid);
  insert into public.rc_share_grants (user_id, project_id, link_id, granted_at)
  values (v_uid, v_row.project_id, v_row.id::text, now())
  on conflict (user_id, project_id, link_id) do update set granted_at = now();

  return jsonb_build_object('ok', true, 'project', v_row.project_id, 'default_tab', v_row.default_tab,
    'label', v_row.label, 'expires_at', v_row.expires_at, 'role', v_row.role, 'granted', true);
end $$;

revoke execute on function public.admin_share_create(text,text,text,integer,text,integer),
  public.admin_share_revoke(uuid,boolean,boolean) from public, anon;
grant execute on function public.admin_share_create(text,text,text,integer,text,integer),
  public.admin_share_revoke(uuid,boolean,boolean) to authenticated, service_role;
grant execute on function public.share_redeem(text,text) to anon, authenticated, service_role;

-- Editor dari link tidak bisa mengajukan penghapusan proyek
create or replace function public.delete_request(p_project text, p_reason text default '', p_name text default '')
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare uid uuid := auth.uid(); nm text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'auth'); end if;
  if public.rc_is_admin() then return jsonb_build_object('ok', false, 'err', 'admin'); end if;
  if not exists (select 1 from public.proj_head where proj_id = p_project)
     and not exists (select 1 from public.proj_data where id = p_project) then
    return jsonb_build_object('ok', false, 'err', 'notfound');
  end if;
  select e.name into nm from public.project_editors e
   where e.project_id = p_project and e.user_id = uid and e.status = 'approved' and e.via_link is null;
  if not found then return jsonb_build_object('ok', false, 'err', 'forbidden'); end if;

  insert into public.project_delete_requests (project_id, user_id, name, reason, status, requested_at)
  values (p_project, uid, coalesce(nullif(btrim(p_name),''), nm, ''), left(coalesce(p_reason,''),300), 'pending', now())
  on conflict (project_id, user_id) do update
    set name = excluded.name, reason = excluded.reason, status = 'pending',
        requested_at = now(), decided_by = null, decided_at = null;
  return jsonb_build_object('ok', true, 'status', 'pending');
end $$;

notify pgrst, 'reload schema';
commit;
