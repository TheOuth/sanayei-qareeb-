-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: notif_add(p_prov uuid, p_kind text, p_title text, p_body text)
-- Returns: void | language: sql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 43d1a99e85fb26901df450f821f7391b | chars: 335

CREATE OR REPLACE FUNCTION public.notif_add(p_prov uuid, p_kind text, p_title text, p_body text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  insert into notifications(provider_id, kind, title, body) values (p_prov, p_kind, left(p_title, 120), left(coalesce(p_body, ''), 600));
$function$
