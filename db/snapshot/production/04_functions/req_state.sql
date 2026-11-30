-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: req_state(r requests)
-- Returns: text | language: sql | volatility: s | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 7586bd37764f399e997714fd9bf12b7d | chars: 279

CREATE OR REPLACE FUNCTION public.req_state(r requests)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select case when r.accept_status = 'pending' and r.created_at < now() - interval '2 hours' then 'expired' else r.accept_status end $function$
