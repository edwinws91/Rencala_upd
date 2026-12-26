begin;

-- Template dipakai bersama: hanya admin atau editor yang disetujui admin (bukan sekadar pembuat proyek sendiri)
create or replace function public._rc_can_manage_templates()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select auth.uid() is not null and (public.rc_is_admin() or exists (
    select 1 from public.project_editors
     where user_id = auth.uid() and status = 'approved' and not coalesce(is_creator, false)));
$$;

-- Ganti pengecekan lama di fungsi yang sudah ada (isi lainnya tidak berubah)
do $do$
declare r record; d text; old constant text := 'public._rc_is_editor_or_admin()';
begin
  for r in select * from (values
      ('public.task_comment_add(text,text,text,text)',                        'public.rc_can_edit(v_pid)'),
      ('public.project_signal_bump(text,integer)',                            'public.rc_can_edit(v_pid)'),
      ('public.tpl_save(text,jsonb,uuid)',                                    'public._rc_can_manage_templates()'),
      ('public.tpl_delete(uuid)',                                             'public._rc_can_manage_templates()')
    ) as t(sig, repl)
  loop
    d := pg_get_functiondef(r.sig::regprocedure);
    if position(old in d) = 0 then raise exception 'Pola tidak ditemukan di %', r.sig; end if;
    execute replace(d, old, r.repl);
  end loop;
end $do$;

-- Baca komentar: tanpa memanggil proj_get (yang menghitung salah password)
create or replace function public._rc_can_read_project(p_project text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select public.rc_can_edit(btrim(p_project)) or exists (
    select 1 from public.proj_data d
     where d.id = btrim(p_project) and d.pw_hash is null and left(d.id, 2) <> '__'
       and (public.rc_can_view(d.id) or exists (
         select 1 from public.rc_view_requests v
          where v.project_id = d.id and v.user_id = auth.uid() and v.status = 'approved')));
$$;

commit;
