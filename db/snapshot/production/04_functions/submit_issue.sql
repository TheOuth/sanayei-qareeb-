-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: submit_issue(p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text, p_kind text, p_url text, p_desc text, p_email text)
-- Returns: uuid | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): d5b6a92a93210f3a4c98c7caa8c49cf4 | chars: 1224

CREATE OR REPLACE FUNCTION public.submit_issue(p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text, p_kind text, p_url text, p_desc text, p_email text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r jsonb := _reporter(p_acc, p_acc_token, p_pid, p_ptoken); nid uuid; k text := left(trim(coalesce(p_kind,'')), 40); u text := left(trim(coalesce(p_url,'')), 500); d text := left(trim(coalesce(p_desc,'')), 2000); e text := lower(left(trim(coalesce(p_email,'')), 200));
begin
  if r is null then raise exception 'forbidden'; end if;
  if length(k) < 2 or length(u) < 3 or length(d) < 10 or e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid'; end if;
  if k = 'الإبلاغ عن مستخدم' and u !~* '^(https?://)?[a-z0-9.-]+\.[a-z]{2,}/\S+' then raise exception 'link_required'; end if;
  perform rate_hit('iss:' || coalesce(r->>'account_id', r->>'provider_id'), 5, 3600);
  insert into issue_reports(kind, url, descr, email, account_id, provider_id, reporter_name, reporter_kind)
    values (k, u, d, e, nullif(r->>'account_id','')::uuid, nullif(r->>'provider_id','')::uuid, coalesce(r->>'name',''), r->>'kind') returning id into nid;
  return nid;
end $function$
