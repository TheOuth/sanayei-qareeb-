-- يرجع app_config و admin_get_settings و provider_public لتعريفاتها قبل v31 ثم يحذف admin_save_store_settings (القيم المخزنة في app_settings تبقى بلا أثر)

create or replace function app_config()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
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
    'price_cap', coalesce(nullif((select value from app_settings where key = 'price_cap'), ''), '1000000')::bigint);
$$;

create or replace function admin_get_settings(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
begin
  perform assert_admin(p_code);
  return app_config() || jsonb_build_object('pay_methods', _pay_methods()) || coalesce((select jsonb_object_agg(key, value) from app_settings where key in ('commission_text', 'commission_account_no', 'commission_account_name', 'commission_whatsapp', 'closed_states', 'legal_privacy', 'legal_terms', 'legal_updated')), '{}'::jsonb);
end $$;

create or replace function provider_public(p providers, p_dist double precision)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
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
    'reply_n', (rs->>'n')::int, 'demo', false)
  from (select count(stars)::int n, coalesce(avg(stars), 0) avg,
               count(*) filter (where success)::int ok, count(*) filter (where not success)::int fail
        from reviews where provider_id = p.id) s, reply_stat(p.id) rs;
$$;

drop function if exists admin_save_store_settings(text, jsonb);
