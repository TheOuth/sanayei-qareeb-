-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_reorder_featured(p_code text, p_ids jsonb)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 46de2fe8dc7d7324b524e31c4fe7b4a3 | chars: 419

CREATE OR REPLACE FUNCTION public.admin_reorder_featured(p_code text, p_ids jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i int := 0; sid text;
begin
  perform assert_admin(p_code);
  for sid in select jsonb_array_elements_text(p_ids) loop
    i := i + 10;
    update services set feat_order = i where id = sid;
  end loop;
  return true;
end $function$
