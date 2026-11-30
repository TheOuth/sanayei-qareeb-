-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: notif_mark_read(p_id uuid, p_token text, p_ids uuid[])
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 82a91bf1d33e5145528c1054dae05053 | chars: 618

CREATE OR REPLACE FUNCTION public.notif_mark_read(p_id uuid, p_token text, p_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  if p_ids is null or coalesce(array_length(p_ids,1),0) = 0 then
    update providers set notif_read_at = now() where id = p_id;
  else
    insert into notif_seen(provider_id, notif_id) select p_id, x from unnest(p_ids) x on conflict do nothing;
  end if;
  return true;
end $function$
