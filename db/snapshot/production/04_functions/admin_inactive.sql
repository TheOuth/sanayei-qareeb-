-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_inactive(p_code text, p_min_days integer)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 01bb8e06dc1a7851b8b931c85da25511 | chars: 819

CREATE OR REPLACE FUNCTION public.admin_inactive(p_code text, p_min_days integer DEFAULT 150)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'email', p.email, 'email_verified', p.email_verified,
      'username', p.username, 'days', floor(extract(epoch from now() - p.last_seen) / 86400), 'left', 180 - floor(extract(epoch from now() - p.last_seen) / 86400),
      'reminded_at', p.inactive_reminded_at, 'status', p.status) order by p.last_seen)
    from providers p where p.status <> 'banned' and p.last_seen < now() - make_interval(days => greatest(30, least(coalesce(p_min_days, 150), 365)))), '[]'::jsonb);
end $function$
