-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_totals(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 0d2f1f9e4d9c8eec8356f812f5912f26 | chars: 781

CREATE OR REPLACE FUNCTION public.admin_totals(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return jsonb_build_object(
    'services_total', (select count(*) from requests where status = 'done' and prov_confirm = 'done'),
    'earn_total', (select coalesce(sum(amount),0) from commissions),
    'earn_paid', (select coalesce(sum(amount),0) from commissions where status = 'paid'),
    'earn_due', (select coalesce(sum(amount),0) from commissions where status = 'due'),
    'first_ts', (select (extract(epoch from min(created_at))*1000)::bigint from commissions),
    'last_ts', (select (extract(epoch from max(created_at))*1000)::bigint from commissions));
end $function$
