-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_appeal_decide(p_code text, p_appeal uuid, p_accept boolean, p_note text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): ca557e337dbe040065cb9730b0c5bd42 | chars: 779

CREATE OR REPLACE FUNCTION public.admin_appeal_decide(p_code text, p_appeal uuid, p_accept boolean, p_note text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ap ban_appeals;
begin
  perform assert_admin(p_code);
  select * into ap from ban_appeals where id = p_appeal and status = 'pending';
  if not found then raise exception 'not_found'; end if;
  if p_accept then return admin_unban(p_code, ap.provider_id, p_note); end if;
  update ban_appeals set status = 'rejected', admin_note = left(coalesce(p_note, ''), 300), decided_at = now() where id = p_appeal;
  insert into audit_log(action, provider_id, detail) values ('appeal_rejected', ap.provider_id, left(coalesce(p_note, ''), 200));
  return true;
end $function$
