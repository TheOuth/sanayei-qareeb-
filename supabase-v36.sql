-- v36: صفحة التحديث (قوقل بلاي + ملف apk من الموقع) وروابط الرسائل (play / site / apk / link) وبث الرسائل بروابط
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('app-files', 'app-files', true, 62914560, array['application/vnd.android.package-archive','application/octet-stream'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function promo_clean_links(p jsonb) returns jsonb language plpgsql immutable set search_path = public as $$
declare r jsonb := '[]'::jsonb; e jsonb; pl text; u text; lb text; dom text;
begin
  if p is null or jsonb_typeof(p) <> 'array' then return '[]'::jsonb; end if;
  if jsonb_array_length(p) > 6 then raise exception 'too_many_links'; end if;
  for e in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(e) <> 'object' then raise exception 'bad_link'; end if;
    pl := lower(coalesce(e->>'p', '')); u := btrim(coalesce(e->>'u', '')); lb := left(btrim(coalesce(e->>'l', '')), 40);
    dom := case pl
      when 'facebook' then 'facebook\.com|fb\.com|fb\.me|fb\.watch'
      when 'instagram' then 'instagram\.com|instagr\.am'
      when 'tiktok' then 'tiktok\.com'
      when 'x' then 'x\.com|twitter\.com'
      when 'youtube' then 'youtube\.com|youtu\.be'
      when 'telegram' then 't\.me|telegram\.me'
      when 'whatsapp' then 'wa\.me|whatsapp\.com'
      when 'play' then 'play\.google\.com'
      when 'site' then 'saqapp\.net'
      when 'apk' then 'saqapp\.net|pwqtvixjkpvyajqmfqpa\.supabase\.co'
      when 'link' then '[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}'
      else null end;
    if dom is null or length(u) > 300 or u ~ '\s' or u !~* ('^https://([a-z0-9-]+\.)*(' || dom || ')([/?#:]|$)') then raise exception 'bad_link'; end if;
    r := r || jsonb_build_array(jsonb_build_object('p', pl, 'u', u, 'l', lb));
  end loop;
  return r;
end $$;
revoke execute on function promo_clean_links(jsonb) from public, anon, authenticated;

-- رسالة لجميع مقدمي الخدمة بروابط قابلة للضغط (kind: broadcast | update)
create or replace function admin_send_broadcast(p_code text, p_title text, p_body text, p_links jsonb, p_kind text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare l jsonb; k text;
begin
  perform assert_admin(p_code);
  if coalesce(trim(p_title), '') = '' then raise exception 'invalid'; end if;
  if coalesce(p_title, '') || ' ' || coalesce(p_body, '') ~* '(https?://|www\.)' then raise exception 'no_links_in_text'; end if;
  l := promo_clean_links(p_links);
  k := case when p_kind = 'update' then 'update' else 'broadcast' end;
  insert into notifications(provider_id, kind, title, body, links)
  values (null, k, left(trim(p_title), 120), left(coalesce(p_body, ''), 600), nullif(l, '[]'::jsonb));
  return true;
end $$;

-- إعدادات التحديث الجديدة
create or replace function admin_save_update_settings(p_code text, p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare u text;
begin
  perform assert_admin(p_code);
  if p ? 'apk_on' then
    insert into app_settings(key, value) values ('apk_on', case when (p->>'apk_on') in ('true','1') then '1' else '0' end) on conflict (key) do update set value = excluded.value;
  end if;
  if p ? 'apk_url' then
    u := btrim(coalesce(p->>'apk_url', ''));
    if u <> '' and (length(u) > 300 or u ~ '\s' or u !~* '^https://([a-z0-9-]+\.)*(saqapp\.net|pwqtvixjkpvyajqmfqpa\.supabase\.co|github\.com|githubusercontent\.com)/') then raise exception 'bad_apk_url'; end if;
    insert into app_settings(key, value) values ('apk_url', u) on conflict (key) do update set value = excluded.value;
  end if;
  return true;
end $$;

create or replace function app_config() returns jsonb language sql stable security definer set search_path = public as $$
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
    'apk_on', coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' and coalesce((select value from app_settings where key = 'apk_url'), '') <> '',
    'apk_url', case when coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' then coalesce((select value from app_settings where key = 'apk_url'), '') else '' end,
    'soc_fb', coalesce(nullif((select value from app_settings where key = 'soc_fb'), ''), 'SanayeiSD'),
    'soc_ig', coalesce(nullif((select value from app_settings where key = 'soc_ig'), ''), 'SanayeiSD'),
    'soc_tt', coalesce(nullif((select value from app_settings where key = 'soc_tt'), ''), 'SanayeiSD'),
    'soc_x', coalesce(nullif((select value from app_settings where key = 'soc_x'), ''), 'SanayeiSD'));
$$;

create or replace function admin_get_settings(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return app_config() || jsonb_build_object('pay_methods', _pay_methods()) || coalesce((select jsonb_object_agg(key, value) from app_settings where key in ('commission_text', 'commission_account_no', 'commission_account_name', 'commission_whatsapp', 'closed_states', 'legal_privacy', 'legal_terms', 'legal_updated')), '{}'::jsonb)
    || jsonb_build_object(
      'admin_show_done', coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1',
      'admin_done_real', (select count(*)::int from requests where status = 'done' and prov_confirm = 'done'),
      'admin_show_play', coalesce((select value from app_settings where key = 'show_play'), '0') = '1',
      'admin_play_url', coalesce((select value from app_settings where key = 'play_url'), ''),
      'admin_apk_on', coalesce((select value from app_settings where key = 'apk_on'), '0') = '1',
      'admin_apk_url', coalesce((select value from app_settings where key = 'apk_url'), ''));
end $$;
