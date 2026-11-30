-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_send_notification(p_code text, p_id uuid, p_title text, p_body text, p_kind text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 32e66b2df25c6b67581f70141b35e893 | chars: 554

CREATE OR REPLACE FUNCTION public.admin_send_notification(p_code text, p_id uuid, p_title text, p_body text, p_kind text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare k text;
begin
  perform assert_admin(p_code);
  if coalesce(trim(p_title), '') = '' then raise exception 'invalid'; end if;
  k := case when p_kind = 'update' then 'update' when p_id is null then 'broadcast' else 'admin' end;
  perform notif_add(p_id, k, trim(p_title), p_body);
  return true;
end $function$
