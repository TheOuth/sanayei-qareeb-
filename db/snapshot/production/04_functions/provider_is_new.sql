-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_is_new(p providers)
-- Returns: boolean | language: sql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 06a5ae4a2d9f27e176a2209c6d6db8bd | chars: 230

CREATE OR REPLACE FUNCTION public.provider_is_new(p providers)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select p.created_at > now() - interval '15 days' and p.open_days < 7 $function$
