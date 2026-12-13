-- v46: ظهور البنر (تطبيق/موقع/الاثنان)، رابط App Store، سجل فشل الإشعارات
alter table public.home_banners add column if not exists target text not null default 'both' check (target in ('app','web','both'));

drop function if exists list_banners();
create or replace function list_banners(p_for text default null) returns jsonb language sql stable security definer set search_path = public as $$
  select case when coalesce((select value from app_settings where key = 'banner_on'), '0') = '1'
    then coalesce((select jsonb_agg(jsonb_build_object('id', id, 'img', img, 'url', url) order by sort, created_at) from home_banners where p_for is null or target in ('both', p_for)), '[]'::jsonb)
    else '[]'::jsonb end;
$$;

create or replace function admin_banners(p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return jsonb_build_object('on', coalesce((select value from app_settings where key = 'banner_on'), '0') = '1',
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'img', img, 'url', url, 'target', target) order by sort, created_at) from home_banners), '[]'::jsonb));
end $$;

drop function if exists admin_add_banner(text, text, text);
create or replace function admin_add_banner(p_code text, p_img text, p_url text default null, p_target text default 'both') returns boolean language plpgsql security definer set search_path = public as $$
declare u text := nullif(btrim(coalesce(p_url, '')), '');
begin
  perform assert_admin(p_code);
  if p_img is null or p_img !~ '^data:image/(jpeg|png|webp);base64,' or length(p_img) > 600000 then raise exception 'invalid'; end if;
  if u is not null and (u !~* '^https://[^\s]+$' or length(u) > 300) then raise exception 'bad_url'; end if;
  if coalesce(p_target, 'both') not in ('app','web','both') then raise exception 'invalid'; end if;
  if (select count(*) from home_banners) >= 8 then raise exception 'too_many'; end if;
  insert into home_banners(img, url, target, sort) values (p_img, u, coalesce(p_target, 'both'), coalesce((select max(sort) from home_banners), 0) + 1);
  return true;
end $$;

create or replace function admin_set_banner_target(p_code text, p_id uuid, p_target text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  if p_target not in ('app','web','both') then raise exception 'invalid'; end if;
  update home_banners set target = p_target where id = p_id;
  return true;
end $$;

revoke execute on function list_banners(text), admin_add_banner(text,text,text,text), admin_set_banner_target(text,uuid,text) from public;
grant execute on function list_banners(text), admin_add_banner(text,text,text,text), admin_set_banner_target(text,uuid,text) to anon, authenticated;

-- App Store
create or replace function public.admin_save_store_settings(p_code text, p jsonb)
 returns boolean language plpgsql security definer set search_path to 'public'
as $function$
declare k text; v text;
begin
  perform assert_admin(p_code);
  if p ? 'show_done_count' then
    insert into app_settings(key, value) values ('show_done_count', case when (p->>'show_done_count') in ('true', '1') then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'show_play' then
    insert into app_settings(key, value) values ('show_play', case when (p->>'show_play') in ('true', '1') then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'play_url' then
    if btrim(coalesce(p->>'play_url', '')) <> '' and btrim(p->>'play_url') !~* '^https://play\.google\.com/[^\s]*$' then raise exception 'bad_play_url'; end if;
    insert into app_settings(key, value) values ('play_url', left(btrim(coalesce(p->>'play_url', '')), 300)) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'show_ios' then
    insert into app_settings(key, value) values ('show_ios', case when (p->>'show_ios') in ('true', '1') then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'ios_url' then
    if btrim(coalesce(p->>'ios_url', '')) <> '' and btrim(p->>'ios_url') !~* '^https://(apps|itunes)\.apple\.com/[^\s]*$' then raise exception 'bad_ios_url'; end if;
    insert into app_settings(key, value) values ('ios_url', left(btrim(coalesce(p->>'ios_url', '')), 300)) on conflict (key) do update set value = excluded.value;
  end if;
  foreach k in array array['soc_fb','soc_ig','soc_tt','soc_x'] loop
    if p ? k then
      v := btrim(coalesce(p->>k, ''));
      v := regexp_replace(v, '^@', '');
      if v <> '' and v !~ '^[A-Za-z0-9._]{1,40}$' then raise exception 'bad_social'; end if;
      insert into app_settings(key, value) values (k, v) on conflict (key) do update set value = excluded.value;
    end if;
  end loop;
  return true;
end $function$;

create or replace function public.app_config() returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select jsonb_build_object(
    'support_whatsapp', coalesce((select value from app_settings where key = 'support_whatsapp'), ''),
    'support_email', coalesce((select value from app_settings where key = 'support_email'), ''),
    'commission_pct', coalesce((select value from app_settings where key = 'commission_pct'), '0')::numeric,
    'commission_fixed', coalesce((select value from app_settings where key = 'commission_fixed'), '0')::numeric,
    'min_build', coalesce(nullif((select value from app_settings where key = 'min_build'), ''), '0')::int,
    'latest_build', coalesce(nullif((select value from app_settings where key = 'latest_build'), ''), '0')::int,
    'update_url', coalesce((select value from app_settings where key = 'update_url'), ''),
    'update_msg', coalesce((select value from app_settings where key = 'update_msg'), ''),
    'closed_states', coalesce((select value from app_settings where key = 'closed_states'), ''),
    'price_floor', coalesce(nullif((select value from app_settings where key = 'price_floor'), ''), '10000')::bigint,
    'price_cap', coalesce(nullif((select value from app_settings where key = 'price_cap'), ''), '1000000')::bigint,
    'show_done_count', coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1',
    'done_count', case when coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1'
      then (select count(*)::int from requests where status = 'done' and prov_confirm = 'done') else 0 end,
    'show_play', coalesce((select value from app_settings where key = 'show_play'), '0') = '1' and coalesce((select value from app_settings where key = 'play_url'), '') <> '',
    'play_url', case when coalesce((select value from app_settings where key = 'show_play'), '0') = '1' then coalesce((select value from app_settings where key = 'play_url'), '') else '' end,
    'show_ios', coalesce((select value from app_settings where key = 'show_ios'), '0') = '1' and coalesce((select value from app_settings where key = 'ios_url'), '') <> '',
    'ios_url', case when coalesce((select value from app_settings where key = 'show_ios'), '0') = '1' then coalesce((select value from app_settings where key = 'ios_url'), '') else '' end,
    'apk_on', coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' and coalesce((select value from app_settings where key = 'apk_url'), '') <> '',
    'apk_url', case when coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' then coalesce((select value from app_settings where key = 'apk_url'), '') else '' end,
    'soc_fb', coalesce(nullif((select value from app_settings where key = 'soc_fb'), ''), 'SanayeiSD'),
    'soc_ig', coalesce(nullif((select value from app_settings where key = 'soc_ig'), ''), 'SanayeiSD'),
    'soc_tt', coalesce(nullif((select value from app_settings where key = 'soc_tt'), ''), 'SanayeiSD'),
    'soc_x', coalesce(nullif((select value from app_settings where key = 'soc_x'), ''), 'SanayeiSD'),
    'hide_empty', coalesce((select value from app_settings where key = 'hide_empty'), '0') = '1');
$function$;

create or replace function public.admin_get_settings(p_code text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
begin
  perform assert_admin(p_code);
  return app_config() || jsonb_build_object('pay_methods', _pay_methods()) || coalesce((select jsonb_object_agg(key, value) from app_settings where key in ('commission_text', 'commission_account_no', 'commission_account_name', 'commission_whatsapp', 'closed_states', 'legal_privacy', 'legal_terms', 'legal_updated')), '{}'::jsonb)
    || jsonb_build_object(
      'admin_show_done', coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1',
      'admin_done_real', (select count(*)::int from requests where status = 'done' and prov_confirm = 'done'),
      'admin_show_play', coalesce((select value from app_settings where key = 'show_play'), '0') = '1',
      'admin_play_url', coalesce((select value from app_settings where key = 'play_url'), ''),
      'admin_show_ios', coalesce((select value from app_settings where key = 'show_ios'), '0') = '1',
      'admin_ios_url', coalesce((select value from app_settings where key = 'ios_url'), ''),
      'admin_apk_on', coalesce((select value from app_settings where key = 'apk_on'), '0') = '1',
      'admin_apk_url', coalesce((select value from app_settings where key = 'apk_url'), ''));
end $function$;

-- سجل فشل الإرسال لتشخيص الإشعارات (يكتبه الخادم فقط)
create table if not exists public.push_log (id bigserial primary key, created_at timestamptz not null default now(), target text, status int, detail text);
alter table public.push_log enable row level security;
revoke all on table public.push_log from public, anon, authenticated;
