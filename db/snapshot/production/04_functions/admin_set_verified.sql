-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_set_verified(p_code text, p_id uuid, p_value boolean, p_doc text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 7bbeae6c23535835dc0b0486779489fb | chars: 578

CREATE OR REPLACE FUNCTION public.admin_set_verified(p_code text, p_id uuid, p_value boolean, p_doc text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  update providers set verified = coalesce(p_value, false),
    verify_doc = case when coalesce(p_value, false) then coalesce(left(p_doc, 200), verify_doc) else '' end,
    verified_at = case when coalesce(p_value, false) then coalesce(verified_at, now()) else null end
  where id = p_id;
  return true;
end $function$
