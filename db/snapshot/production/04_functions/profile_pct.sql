-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: profile_pct(p providers)
-- Returns: integer | language: sql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 1527f998f195eac7659c5bb2eb9f736c | chars: 524

CREATE OR REPLACE FUNCTION public.profile_pct(p providers)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select (case when p.photo <> '' then 30 else 0 end) + (case when length(trim(p.bio)) >= 20 then 25 else 0 end)
       + (case when length(trim(p.hood)) > 0 then 15 else 0 end) + (case when p.price > 0 and p.price_max >= p.price then 10 else 0 end)
       + (case when p.experience > 0 then 10 else 0 end) + (case when p.password_hash is not null then 10 else 0 end);
$function$
