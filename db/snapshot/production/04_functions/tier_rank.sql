-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: tier_rank(t text)
-- Returns: integer | language: sql | volatility: i | security_definer: False
-- proconfig: None | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): c2f3104d9c1b751cd81efc020c4cc787 | chars: 223

CREATE OR REPLACE FUNCTION public.tier_rank(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case t when 'gray' then 1 when 'green' then 2 when 'blue' then 3 when 'gold' then 4 else 0 end $function$
