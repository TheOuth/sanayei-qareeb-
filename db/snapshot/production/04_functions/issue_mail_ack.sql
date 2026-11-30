-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: issue_mail_ack(p_issue uuid, p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 0626e74f728c50e4225c09dab28ab16a | chars: 810

CREATE OR REPLACE FUNCTION public.issue_mail_ack(p_issue uuid, p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r jsonb := _reporter(p_acc, p_acc_token, p_pid, p_ptoken); i issue_reports;
begin
  if r is null then raise exception 'forbidden'; end if;
  select * into i from issue_reports where id = p_issue and not ack_sent
    and ((account_id is not null and account_id = nullif(r->>'account_id','')::uuid) or (provider_id is not null and provider_id = nullif(r->>'provider_id','')::uuid));
  if not found then raise exception 'not_found'; end if;
  update issue_reports set ack_sent = true where id = i.id;
  return jsonb_build_object('email', i.email, 'kind', i.kind, 'id', i.id);
end $function$
