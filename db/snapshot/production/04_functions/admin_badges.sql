-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_badges(p_code text, p_filter text, p_q text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 54fc67cc1b9f493f5d78f0cc3378dcf6 | chars: 1084

CREATE OR REPLACE FUNCTION public.admin_badges(p_code text, p_filter text DEFAULT 'pending'::text, p_q text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(x order by (x->>'created')::bigint desc) from (
    select jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'city_id', p.city_id, 'photo', p.photo, 'jobs', job_count(p.id), 'pct', profile_pct(p),
      'gray_status', p.gray_status, 'manual', p.badge_manual, 'reason', p.badge_reason, 'tier', provider_tier(p), 'verified', p.verified,
      'created', (extract(epoch from p.created_at) * 1000)::bigint) x
    from providers p
    where p.status in ('approved','suspended')
      and (case p_filter when 'pending' then p.gray_status = 'pending' when 'manual' then p.badge_manual <> '' when 'all' then true else false end)
      and (p_q is null or p_q = '' or p.name ilike '%' || p_q || '%' or p.phone like '%' || p_q || '%')
    limit 100) z), '[]'::jsonb);
end $function$
