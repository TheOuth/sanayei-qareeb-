-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_set_username(p_code text, p_id uuid, p_username text)
-- Returns: text | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 2a8a61c494e235579101a3ce69329c6a | chars: 540

CREATE OR REPLACE FUNCTION public.admin_set_username(p_code text, p_id uuid, p_username text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u text;
begin
  perform assert_admin(p_code);
  u := check_username(p_username);
  if exists (select 1 from providers where lower(username) = u and id <> p_id) then raise exception 'taken'; end if;
  update providers set username = u where id = p_id;
  update reserved_usernames set assigned_to = p_id where name = u;
  return u;
end $function$
