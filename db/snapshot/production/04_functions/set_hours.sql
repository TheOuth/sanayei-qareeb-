-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: set_hours(p_id uuid, p_token text, p_from text, p_to text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): a3a36fa10a7c4413e844f54b72c029be | chars: 496

CREATE OR REPLACE FUNCTION public.set_hours(p_id uuid, p_token text, p_from text, p_to text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_from !~ '^\d{2}:\d{2}$' or p_to !~ '^\d{2}:\d{2}$' then raise exception 'forbidden'; end if;
  update providers set work_from = p_from, work_to = p_to, last_seen = now() where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  return true;
end $function$
