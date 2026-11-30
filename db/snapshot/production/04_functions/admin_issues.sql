-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_issues(p_code text, p_closed boolean)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 730d8a8277c194ec1ca761a3182b96e9 | chars: 647

CREATE OR REPLACE FUNCTION public.admin_issues(p_code text, p_closed boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'url', url, 'descr', descr, 'email', email, 'reporter', reporter_name, 'reporter_kind', reporter_kind, 'status', status, 'note', admin_note, 'ts', (extract(epoch from created_at)*1000)::bigint) order by created_at desc), '[]'::jsonb)
    from issue_reports where (status in ('resolved','rejected')) = coalesce(p_closed, false));
end $function$
