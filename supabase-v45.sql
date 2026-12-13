-- v45: رابط لكل بنر (https فقط)
alter table public.home_banners add column if not exists url text;

create or replace function list_banners() returns jsonb language sql stable security definer set search_path = public as $$
  select case when coalesce((select value from app_settings where key = 'banner_on'), '0') = '1'
    then coalesce((select jsonb_agg(jsonb_build_object('id', id, 'img', img, 'url', url) order by sort, created_at) from home_banners), '[]'::jsonb)
    else '[]'::jsonb end;
$$;

create or replace function admin_banners(p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return jsonb_build_object('on', coalesce((select value from app_settings where key = 'banner_on'), '0') = '1',
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'img', img, 'url', url) order by sort, created_at) from home_banners), '[]'::jsonb));
end $$;

drop function if exists admin_add_banner(text, text);
create or replace function admin_add_banner(p_code text, p_img text, p_url text default null) returns boolean language plpgsql security definer set search_path = public as $$
declare u text := nullif(btrim(coalesce(p_url, '')), '');
begin
  perform assert_admin(p_code);
  if p_img is null or p_img !~ '^data:image/(jpeg|png|webp);base64,' or length(p_img) > 600000 then raise exception 'invalid'; end if;
  if u is not null and (u !~* '^https://[^\s]+$' or length(u) > 300) then raise exception 'bad_url'; end if;
  if (select count(*) from home_banners) >= 8 then raise exception 'too_many'; end if;
  insert into home_banners(img, url, sort) values (p_img, u, coalesce((select max(sort) from home_banners), 0) + 1);
  return true;
end $$;

create or replace function admin_set_banner_url(p_code text, p_id uuid, p_url text) returns boolean language plpgsql security definer set search_path = public as $$
declare u text := nullif(btrim(coalesce(p_url, '')), '');
begin
  perform assert_admin(p_code);
  if u is not null and (u !~* '^https://[^\s]+$' or length(u) > 300) then raise exception 'bad_url'; end if;
  update home_banners set url = u where id = p_id;
  return true;
end $$;

revoke execute on function admin_add_banner(text,text,text), admin_set_banner_url(text,uuid,text) from public;
grant execute on function admin_add_banner(text,text,text), admin_set_banner_url(text,uuid,text) to anon, authenticated;
