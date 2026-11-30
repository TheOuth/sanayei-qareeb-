-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_reports(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): d86785fc91da6d3485a99b7ac1736c64 | chars: 590

CREATE OR REPLACE FUNCTION public.admin_reports(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'provider_id', r.provider_id, 'provider_name', p.name, 'provider_status', p.status,
    'reason', r.reason, 'reporter', r.reporter_name, 'ts', (extract(epoch from r.created_at) * 1000)::bigint) order by r.created_at desc), '[]')
    from reports r join providers p on p.id = r.provider_id where r.status = 'open');
end $function$
