-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_reserved_list(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 6ff36c4957cc346789cfa27c09e02d98 | chars: 494

CREATE OR REPLACE FUNCTION public.admin_reserved_list(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(jsonb_build_object('name', r.name, 'note', r.note, 'assigned_to', r.assigned_to, 'assigned_name', p.name, 'assigned_user', p.username) order by r.name)
    from reserved_usernames r left join providers p on p.id = r.assigned_to), '[]'::jsonb);
end $function$
