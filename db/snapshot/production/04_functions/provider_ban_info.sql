-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_ban_info(p_id uuid, p_token text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 80ebee15fb36d2ddad1b15d7bc0283b9 | chars: 1151

CREATE OR REPLACE FUNCTION public.provider_ban_info(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers; ap ban_appeals; rs text;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.status <> 'banned' then return jsonb_build_object('banned', false); end if;
  select reason into rs from bans where provider_id = p_id and lifted_at is null order by created_at desc limit 1;
  select * into ap from ban_appeals where provider_id = p_id order by created_at desc limit 1;
  return jsonb_build_object('banned', true, 'reason', coalesce(rs, ''),
    'due', coalesce((select sum(amount) from commissions where provider_id = p_id and status = 'due'), 0),
    'appeal', case when ap.id is null then null else jsonb_build_object('status', ap.status, 'body', ap.body, 'note', ap.admin_note, 'ts', (extract(epoch from ap.created_at) * 1000)::bigint) end,
    'can_appeal', ap.id is null or (ap.status = 'rejected' and ap.decided_at < now() - interval '3 days'));
end $function$
