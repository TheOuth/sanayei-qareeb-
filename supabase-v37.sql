-- مساحات الإعلانات في الموقع فقط (مقفلة افتراضيًا)
create or replace function ads_config() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'on', coalesce((select value from app_settings where key = 'ads_on'), '0') = '1' and coalesce((select value from app_settings where key = 'ads_client'), '') <> '',
    'client', case when coalesce((select value from app_settings where key = 'ads_on'), '0') = '1' then coalesce((select value from app_settings where key = 'ads_client'), '') else '' end,
    'slot', case when coalesce((select value from app_settings where key = 'ads_on'), '0') = '1' then coalesce((select value from app_settings where key = 'ads_slot'), '') else '' end);
$$;
grant execute on function ads_config() to anon, authenticated;

create or replace function admin_get_ads(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return jsonb_build_object('on', coalesce((select value from app_settings where key = 'ads_on'), '0') = '1',
    'client', coalesce((select value from app_settings where key = 'ads_client'), ''),
    'slot', coalesce((select value from app_settings where key = 'ads_slot'), ''));
end $$;

create or replace function admin_save_ads(p_code text, p jsonb) returns boolean language plpgsql security definer set search_path = public as $$
declare c text := btrim(coalesce(p->>'client', '')); s text := btrim(coalesce(p->>'slot', ''));
begin
  perform assert_admin(p_code);
  if c <> '' and c !~ '^ca-pub-[0-9]{8,20}$' then raise exception 'bad_client'; end if;
  if s <> '' and s !~ '^[0-9]{5,20}$' then raise exception 'bad_slot'; end if;
  insert into app_settings(key, value) values ('ads_client', c) on conflict (key) do update set value = excluded.value;
  insert into app_settings(key, value) values ('ads_slot', s) on conflict (key) do update set value = excluded.value;
  insert into app_settings(key, value) values ('ads_on', case when (p->>'on') in ('true','1') and c <> '' then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  return true;
end $$;
revoke execute on function admin_get_ads(text), admin_save_ads(text, jsonb) from public;
grant execute on function admin_get_ads(text), admin_save_ads(text, jsonb) to anon, authenticated;
