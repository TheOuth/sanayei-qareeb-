-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: reply_stat(pid uuid)
-- Returns: jsonb | language: sql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): b792c01c2ad178a8f8177cd3f6820a7c | chars: 565

CREATE OR REPLACE FUNCTION public.reply_stat(pid uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object('n', count(*)::int,
    'fast', (count(*) filter (where responded_at is not null and responded_at - created_at <= interval '15 minutes'))::int)
  from requests where provider_id = pid and channel = 'app' and created_at > now() - interval '90 days'
    and (accept_status in ('accepted','declined') or (accept_status = 'pending' and created_at < now() - interval '2 hours')) $function$
