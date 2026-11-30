-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: assert_admin(p_code text)
-- Returns: void | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 484f65567511a0647a1edefddbbea098 | chars: 364

CREATE OR REPLACE FUNCTION public.assert_admin(p_code text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_code is null or p_code <> (select value from app_settings where key = 'admin_code') then
    perform pg_sleep(1.5); -- تبطئ محاولات التخمين
    raise exception 'forbidden';
  end if;
end $function$
