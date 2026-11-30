-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_delete_service(p_code text, p_id text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 57d31fb4b785638f097eb290b1f77d48 | chars: 387

CREATE OR REPLACE FUNCTION public.admin_delete_service(p_code text, p_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  if exists (select 1 from providers where p_id = any(services)) then raise exception 'in_use'; end if;
  delete from services where id = p_id;
  return true;
end $function$
