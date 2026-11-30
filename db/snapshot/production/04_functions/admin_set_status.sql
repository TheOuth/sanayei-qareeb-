-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_set_status(p_code text, p_id uuid, p_status text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): c12cdf7e012d213332df95b981dcb754 | chars: 844

CREATE OR REPLACE FUNCTION public.admin_set_status(p_code text, p_id uuid, p_status text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare cur text;
begin
  perform assert_admin(p_code);
  if p_status not in ('pending','approved','rejected','suspended','banned') then raise exception 'forbidden'; end if;
  select status into cur from providers where id = p_id;
  if p_status = 'banned' then return admin_ban_provider(p_code, p_id, ''); end if;
  if cur = 'banned' then
    update bans set lifted_at = now() where provider_id = p_id and lifted_at is null;
    update ban_appeals set status = 'accepted', decided_at = now() where provider_id = p_id and status = 'pending';
  end if;
  update providers set status = p_status, last_seen = now() where id = p_id;
  return true;
end $function$
