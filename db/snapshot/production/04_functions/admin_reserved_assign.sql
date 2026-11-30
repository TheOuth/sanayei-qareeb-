-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_reserved_assign(p_code text, p_name text, p_provider uuid)
-- Returns: text | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 8c346e774f64341af6b3671f55c21dcf | chars: 657

CREATE OR REPLACE FUNCTION public.admin_reserved_assign(p_code text, p_name text, p_provider uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u text := lower(trim(p_name));
begin
  perform assert_admin(p_code);
  if not exists (select 1 from reserved_usernames where name = u) then raise exception 'invalid'; end if;
  if exists (select 1 from providers where lower(username) = u and id <> p_provider) then raise exception 'taken'; end if;
  update providers set username = u where id = p_provider;
  update reserved_usernames set assigned_to = p_provider where name = u;
  return u;
end $function$
