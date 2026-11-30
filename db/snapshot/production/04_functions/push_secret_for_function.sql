-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: push_secret_for_function()
-- Returns: text | language: sql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 1bf5cec0f9f032875fa5b84682ec2a5d | chars: 203

CREATE OR REPLACE FUNCTION public.push_secret_for_function()
 RETURNS text
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select v from push_cfg where k = 'secret' $function$
