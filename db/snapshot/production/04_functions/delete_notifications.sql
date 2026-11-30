-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: delete_notifications(p_id uuid, p_token text, p_ids uuid[])
-- Returns: integer | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): e87db55b5f0f83cd0e5e5db96902e8c2 | chars: 679

CREATE OR REPLACE FUNCTION public.delete_notifications(p_id uuid, p_token text, p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c int := 0;
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  insert into notif_hidden(provider_id, notif_id)
    select p_id, n.id from notifications n where n.provider_id is null and (p_ids is null or n.id = any(p_ids))
    on conflict do nothing;
  get diagnostics c = row_count;
  delete from notifications where provider_id = p_id and (p_ids is null or id = any(p_ids));
  return c;
end $function$
