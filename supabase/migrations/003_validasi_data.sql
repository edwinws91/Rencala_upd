begin;

create or replace function public.rc_data_valid(p jsonb)
returns boolean language sql immutable as $fn$
  select p is null or not (
    jsonb_path_exists(p,
      '$.**.color ? (@.type() == "string" && !(@ like_regex "^(#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8}))?$" flag "i"))')
    or jsonb_path_exists(p, '$.**.id ? (@.type() == "string" && !(@ like_regex "^[A-Za-z0-9_.:-]*$"))')
    or jsonb_path_exists(p, '$.**.pid ? (@.type() == "string" && !(@ like_regex "^[A-Za-z0-9_.:-]*$"))')
    or jsonb_path_exists(p, '$.**.parentId ? (@.type() == "string" && !(@ like_regex "^[A-Za-z0-9_.:-]*$"))')
    or jsonb_path_exists(p, '$.**.parent ? (@.type() == "string" && !(@ like_regex "^[A-Za-z0-9_.:-]*$"))')
    or jsonb_path_exists(p, '$.**.prog ? (@.type() == "string" && !(@ like_regex "^[0-9]*([.][0-9]+)?$"))')
  );
$fn$;

create or replace function public.rc_check_proj_data()
returns trigger language plpgsql set search_path to 'public' as $fn$
begin
  if left(new.id, 2) <> '__' and not (
       public.rc_data_valid(new.meta) and public.rc_data_valid(new.tasks) and public.rc_data_valid(new.snaps)) then
    raise exception 'rc_invalid: data proyek berisi warna/ID/progres tidak valid' using errcode = '22023';
  end if;
  return new;
end $fn$;

drop trigger if exists rc_check_proj_data on public.proj_data;
create trigger rc_check_proj_data
  before insert or update of meta, tasks, snaps on public.proj_data
  for each row execute function public.rc_check_proj_data();

commit;

-- Cek data lama: idealnya TIDAK ADA baris. Proyek yang muncul di sini tidak bisa disimpan sampai datanya dibetulkan.
select id, name,
       public.rc_data_valid(meta)  as meta_ok,
       public.rc_data_valid(tasks) as tasks_ok,
       public.rc_data_valid(snaps) as snaps_ok
  from public.proj_data
 where left(id, 2) <> '__'
   and not (public.rc_data_valid(meta) and public.rc_data_valid(tasks) and public.rc_data_valid(snaps));
