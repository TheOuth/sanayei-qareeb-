-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_notifications(p_id uuid, p_token text, p_mark boolean)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 1e4db0c6e378c9f3edb390d930d3723b | chars: 1126

CREATE OR REPLACE FUNCTION public.provider_notifications(p_id uuid, p_token text, p_mark boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers; res jsonb;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(x order by x.ts desc) from (
        select n.id, n.kind, n.title, n.body, (extract(epoch from n.created_at) * 1000)::bigint ts,
          (n.created_at > pr.notif_read_at and not exists (select 1 from notif_seen s where s.provider_id = p_id and s.notif_id = n.id)) as unread
        from notifications n where (n.provider_id = p_id or n.provider_id is null) and n.created_at > pr.created_at
          and not exists (select 1 from notif_hidden h where h.provider_id = p_id and h.notif_id = n.id)
        order by n.created_at desc limit 60) x), '[]'::jsonb)) into res;
  if p_mark then update providers set notif_read_at = now() where id = p_id; end if;
  return res;
end $function$
