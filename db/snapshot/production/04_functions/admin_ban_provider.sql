-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_ban_provider(p_code text, p_id uuid, p_reason text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 4e99847c076f879bd55b006e11af9b02 | chars: 1146

CREATE OR REPLACE FUNCTION public.admin_ban_provider(p_code text, p_id uuid, p_reason text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers;
begin
  perform assert_admin(p_code);
  select * into pr from providers where id = p_id;
  if not found then raise exception 'not_found'; end if;
  update providers set status = 'banned', available = false, last_seen = now() where id = p_id;
  if exists (select 1 from bans where provider_id = p_id and lifted_at is null) then
    update bans set reason = left(coalesce(p_reason, ''), 300) where provider_id = p_id and lifted_at is null;
  else
    insert into bans(provider_id, name, name_norm, birth_date, phone, email, reason)
      values (p_id, pr.name, norm_ar(pr.name), pr.birth_date, pr.phone, nullif(lower(coalesce(pr.email, '')), ''), left(coalesce(p_reason, ''), 300));
  end if;
  update requests set accept_status = 'declined' where provider_id = p_id and accept_status = 'pending';
  insert into audit_log(action, provider_id, detail) values ('ban', p_id, left(coalesce(p_reason, ''), 200));
  return true;
end $function$
