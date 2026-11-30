-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: client_ip()
-- Returns: text | language: sql | volatility: s | security_definer: False
-- proconfig: None | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 3a7ba7187a5ec455a4c23767dcfe9dc1 | chars: 250

CREATE OR REPLACE FUNCTION public.client_ip()
 RETURNS text
 LANGUAGE sql
 STABLE
AS $function$
  select coalesce(nullif(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1), ''), 'unknown')
$function$
