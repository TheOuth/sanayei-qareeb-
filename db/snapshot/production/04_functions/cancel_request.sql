-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: cancel_request(p_request uuid, p_anon text)
-- Returns: boolean | language: sql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): e6aa7019242e682c5c9d5fe903cde983 | chars: 318

CREATE OR REPLACE FUNCTION public.cancel_request(p_request uuid, p_anon text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update requests set accept_status = 'cancelled' where id = p_request and anon_id = p_anon and accept_status = 'pending' returning true $function$
