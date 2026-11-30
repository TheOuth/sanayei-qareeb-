-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: set_available(p_id uuid, p_token text, p_value boolean)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 0790a3dc27886710b1a932c64a1010d9 | chars: 401

CREATE OR REPLACE FUNCTION public.set_available(p_id uuid, p_token text, p_value boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update providers set available = p_value, last_seen = now() where id = p_id and token = p_token and status <> 'banned';
  if not found then raise exception 'forbidden'; end if;
  return true;
end $function$
