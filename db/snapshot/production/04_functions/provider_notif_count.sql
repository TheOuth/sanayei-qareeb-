-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_notif_count(p_id uuid, p_token text)
-- Returns: integer | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): c047a468ca047929dad58b9d48a3fd72 | chars: 737

CREATE OR REPLACE FUNCTION public.provider_notif_count(p_id uuid, p_token text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers; c int;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  select count(*)::int into c from notifications n where (n.provider_id = p_id or n.provider_id is null) and n.created_at > pr.notif_read_at and n.created_at > pr.created_at
    and not exists (select 1 from notif_hidden h where h.provider_id = p_id and h.notif_id = n.id)
    and not exists (select 1 from notif_seen s where s.provider_id = p_id and s.notif_id = n.id);
  return c;
end $function$
