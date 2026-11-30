-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: set_username(p_id uuid, p_token text, p_username text)
-- Returns: text | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 1da0bac073dfb8c9eab82fb0cef0af02 | chars: 815

CREATE OR REPLACE FUNCTION public.set_username(p_id uuid, p_token text, p_username text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u text; pr providers;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.username_changed then raise exception 'already'; end if;
  u := check_username(p_username);
  if exists (select 1 from reserved_usernames r where r.name = u and r.assigned_to is distinct from p_id) then raise exception 'reserved'; end if;
  if exists (select 1 from providers where lower(username) = u and id <> p_id) then raise exception 'taken'; end if;
  update providers set username = u, username_changed = true where id = p_id;
  return u;
end $function$
