-- ===== v31: عداد الخدمات المنفذة (إظهار/إخفاء) + رابط متجر Google Play (إظهار/إخفاء) + تاريخ الانضمام =====
-- لا يغيّر أي جدول. الإعدادات تُخزَّن في app_settings. لا يمس دوال الـ push.

-- أرقام الإعدادات العامة: العداد لا يُرجَع إلا إذا كان مفعّلًا، والرابط لا يُرجَع إلا إذا كان مفعّلًا وغير فارغ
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
    'play_url', case when coalesce((select value from app_settings where key = 'show_play'), '0') = '1' then coalesce((select value from app_settings where key = 'play_url'), '') else '' end);
$$;

-- للمدير: القيم الخام (حتى وهي مخفية) والعدد الحقيقي للمعاينة
create or replace function admin_get_settings(p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return app_config() || jsonb_build_object('pay_methods', _pay_methods()) || coalesce((select jsonb_object_agg(key, value) from app_settings where key in ('commission_text', 'commission_account_no', 'commission_account_name', 'commission_whatsapp', 'closed_states', 'legal_privacy', 'legal_terms', 'legal_updated')), '{}'::jsonb)
    || jsonb_build_object(
      'admin_show_done', coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1',
      'admin_done_real', (select count(*)::int from requests where status = 'done' and prov_confirm = 'done'),
      'admin_show_play', coalesce((select value from app_settings where key = 'show_play'), '0') = '1',
      'admin_play_url', coalesce((select value from app_settings where key = 'play_url'), ''));
end $$;

-- حفظ الإعدادات الجديدة فقط (تُرسَل منها ما تريد تغييره)
create or replace function admin_save_store_settings(p_code text, p jsonb) returns boolean language plpgsql security definer set search_path = public as $$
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
  return true;
end $$;
revoke execute on function admin_save_store_settings(text, jsonb) from public, anon, authenticated;
grant execute on function admin_save_store_settings(text, jsonb) to anon, authenticated;

-- تاريخ الانضمام (بتوقيت الخرطوم) ضمن بيانات مقدم الخدمة العامة وبياناته الذاتية
create or replace function provider_public(p providers, p_dist double precision) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'name', p.name, 'services', to_jsonb(p.services), 'state_id', p.state_id, 'city_id', p.city_id,
    'hood', p.hood, 'experience', p.experience, 'price', p.price, 'price_max', p.price_max, 'bio', p.bio, 'from', p.work_from, 'to', p.work_to,
    'available', is_available(p),
    'off', case when is_available(p) then null when not p.available then 'busy' when not in_hours(p) then 'hours' else 'away' end,
    'seen_s', case when p.last_seen is null then null else greatest(0, extract(epoch from (now() - p.last_seen))::bigint) end,
    'photo', p.photo, 'verified', p.verified, 'jobs', job_count(p.id), 'tier', provider_tier(p), 'username', p.username, 'age', case when p.birth_date is null then null else date_part('year', age(p.birth_date))::int end,
    'distance_km', case when p_dist is null then null else round(p_dist::numeric, 1) end,
    'rating', case when s.n >= 3 then round(s.avg::numeric, 1) else null end,
    'rating_n', s.n, 'ok', s.ok, 'fail', s.fail, 'is_new', provider_is_new(p), 'state_closed', state_closed(p.state_id),
    'reply_pct', case when (rs->>'n')::int >= 3 then round(100.0 * (rs->>'fast')::int / (rs->>'n')::int)::int else null end,
    'reply_n', (rs->>'n')::int, 'demo', false,
    'joined', to_char(p.created_at at time zone 'Africa/Khartoum', 'YYYY-MM-DD'))
  from (select count(stars)::int n, coalesce(avg(stars), 0) avg,
               count(*) filter (where success)::int ok, count(*) filter (where not success)::int fail
        from reviews where provider_id = p.id) s, reply_stat(p.id) rs;
$$;
