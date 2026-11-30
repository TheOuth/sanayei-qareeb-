-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: norm_ar(t text)
-- Returns: text | language: sql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 3063b88aafd227e30d964c902274ea35 | chars: 281

CREATE OR REPLACE FUNCTION public.norm_ar(t text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select trim(regexp_replace(translate(lower(regexp_replace(coalesce(t, ''), E'[ً-ٟـ]', '', 'g')), E'أإآىة', E'ااايه'), '\s+', ' ', 'g'))
$function$
