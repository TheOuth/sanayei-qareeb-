-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_change_code(p_code text, p_new text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 7e5ae603a1035d0feb6dc4cdd04c29f1 | chars: 381

CREATE OR REPLACE FUNCTION public.admin_change_code(p_code text, p_new text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  if length(coalesce(p_new, '')) < 8 then raise exception 'weak'; end if;
  update app_settings set value = p_new where key = 'admin_code';
  return true;
end $function$
