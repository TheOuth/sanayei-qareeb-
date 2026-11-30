-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: report_provider(p_id uuid, p_anon text, p_reason text, p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 3aa90b06e5ead284b5966c7d10c9ca55 | chars: 851

CREATE OR REPLACE FUNCTION public.report_provider(p_id uuid, p_anon text, p_reason text, p_acc uuid DEFAULT NULL::uuid, p_acc_token text DEFAULT NULL::text, p_pid uuid DEFAULT NULL::uuid, p_ptoken text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r jsonb := _reporter(p_acc, p_acc_token, p_pid, p_ptoken);
begin
  if length(trim(coalesce(p_reason,''))) < 3 then raise exception 'invalid'; end if;
  insert into reports(provider_id, anon_id, reason, reporter_name) values (p_id, p_anon, left(trim(p_reason), 300), coalesce(r->>'name',''));
  if (select count(distinct anon_id) from reports where provider_id = p_id and status = 'open') >= 3 then
    update providers set status = 'suspended' where id = p_id and status = 'approved';
  end if;
  return true;
end $function$
