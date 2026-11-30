-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_counts(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 151094f0a306fdb7050fde88aa4119aa | chars: 598

CREATE OR REPLACE FUNCTION public.admin_counts(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return jsonb_build_object('badges', (select count(*) from providers where gray_status = 'pending' and status = 'approved'),
                            'custom', (select count(*) from custom_services where status = 'pending'),
                            'commissions', (select count(*) from commissions where status = 'due'),
                            'unpaid', _unpaid_jobs());
end $function$
