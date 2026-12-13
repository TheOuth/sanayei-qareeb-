-- v43: بنر إعلاني في الرئيسية (صور بلا نص، من لوحة المدير)
create table if not exists public.home_banners (
  id uuid primary key default gen_random_uuid(),
  img text not null,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.home_banners enable row level security;
revoke all on table public.home_banners from public, anon, authenticated;

-- للزبائن: تُرجع الصور فقط إن كان البنر مفعّلًا
create or replace function list_banners() returns jsonb language sql stable security definer set search_path = public as $$
  select case when coalesce((select value from app_settings where key = 'banner_on'), '0') = '1'
    then coalesce((select jsonb_agg(jsonb_build_object('id', id, 'img', img) order by sort, created_at) from home_banners), '[]'::jsonb)
    else '[]'::jsonb end;
$$;

create or replace function admin_banners(p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return jsonb_build_object('on', coalesce((select value from app_settings where key = 'banner_on'), '0') = '1',
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'img', img) order by sort, created_at) from home_banners), '[]'::jsonb));
end $$;

create or replace function admin_add_banner(p_code text, p_img text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  if p_img is null or p_img !~ '^data:image/(jpeg|png|webp);base64,' or length(p_img) > 600000 then raise exception 'invalid'; end if;
  if (select count(*) from home_banners) >= 8 then raise exception 'too_many'; end if;
  insert into home_banners(img, sort) values (p_img, coalesce((select max(sort) from home_banners), 0) + 1);
  return true;
end $$;

create or replace function admin_delete_banner(p_code text, p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  delete from home_banners where id = p_id;
  return true;
end $$;

create or replace function admin_set_banner_on(p_code text, p_on boolean) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  insert into app_settings(key, value) values ('banner_on', case when p_on then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  return true;
end $$;

revoke execute on function list_banners(), admin_banners(text), admin_add_banner(text,text), admin_delete_banner(text,uuid), admin_set_banner_on(text,boolean) from public;
grant execute on function list_banners(), admin_banners(text), admin_add_banner(text,text), admin_delete_banner(text,uuid), admin_set_banner_on(text,boolean) to anon, authenticated;
