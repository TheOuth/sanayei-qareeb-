-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: issue_mail_status(p_code text, p_id uuid)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): f48d9fca0b6f647f1fac8d5cbd86e52a | chars: 464

CREATE OR REPLACE FUNCTION public.issue_mail_status(p_code text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i issue_reports;
begin
  perform assert_admin(p_code);
  select * into i from issue_reports where id = p_id;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object('email', i.email, 'kind', i.kind, 'status', i.status, 'note', i.admin_note);
end $function$
