-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: haversine_km(a double precision, b double precision, c double precision, d double precision)
-- Returns: double precision | language: sql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 31157a92df250a412b23ee77f913d3b6 | chars: 380

CREATE OR REPLACE FUNCTION public.haversine_km(a double precision, b double precision, c double precision, d double precision)
 RETURNS double precision
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select 2 * 6371 * asin(sqrt(
    power(sin(radians(c - a) / 2), 2) +
    cos(radians(a)) * cos(radians(c)) * power(sin(radians(d - b) / 2), 2)));
$function$
