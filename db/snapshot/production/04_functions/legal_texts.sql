-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: legal_texts()
-- Returns: jsonb | language: sql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 865d0eb4619dc95ee862389f1e387482 | chars: 476

CREATE OR REPLACE FUNCTION public.legal_texts()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'privacy', coalesce((select value from app_settings where key = 'legal_privacy'), ''),
    'terms', coalesce((select value from app_settings where key = 'legal_terms'), ''),
    'updated', coalesce(nullif((select value from app_settings where key = 'legal_updated'), ''), '0')::bigint);
$function$
