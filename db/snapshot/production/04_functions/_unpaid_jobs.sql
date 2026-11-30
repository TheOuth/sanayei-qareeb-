-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: _unpaid_jobs()
-- Returns: bigint | language: sql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 802f176f8ed30e8e15fee31269c8f738 | chars: 677

CREATE OR REPLACE FUNCTION public._unpaid_jobs()
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with fx as (select coalesce(nullif((select value from app_settings where key = 'commission_fixed'), ''), '0')::numeric f),
  j as (select p.id, (select count(*) from requests r where r.provider_id = p.id and r.status = 'done' and r.prov_confirm = 'done') jobs,
               coalesce((select sum(c.amount) from commission_payments c where c.provider_id = p.id), 0) paid from providers p)
  select coalesce(sum(greatest(0, j.jobs - floor(j.paid / (select f from fx)))), 0)::bigint from j where (select f from fx) > 0
$function$
