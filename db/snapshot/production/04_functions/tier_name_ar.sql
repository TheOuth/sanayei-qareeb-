-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: tier_name_ar(t text)
-- Returns: text | language: sql | volatility: i | security_definer: False
-- proconfig: None | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): ffa7fe0a702407c97ba5687ed1681a1f | chars: 257

CREATE OR REPLACE FUNCTION public.tier_name_ar(t text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case t when 'gray' then 'الرمادية' when 'green' then 'الخضراء' when 'blue' then 'الزرقاء' when 'gold' then 'الذهبية' else '' end $function$
