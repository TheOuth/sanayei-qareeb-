-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: my_custom_services(p_id uuid, p_token text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 539902789869b0e157510e331ede21a5 | chars: 607

CREATE OR REPLACE FUNCTION public.my_custom_services(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'status', status, 'admin_note', admin_note, 'suggest', suggest) order by created_at desc)
    from (select * from custom_services where provider_id = p_id order by created_at desc limit 10) c), '[]'::jsonb);
end $function$
