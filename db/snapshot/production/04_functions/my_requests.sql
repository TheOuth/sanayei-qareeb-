-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: my_requests(p_anon text)
-- Returns: jsonb | language: sql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 809e42d32f1e9544f397280ce18deff1 | chars: 749

CREATE OR REPLACE FUNCTION public.my_requests(p_anon text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'provider_id', r.provider_id, 'provider_name', p.name, 'service', r.service,
    'channel', r.channel, 'status', r.status, 'accept', req_state(r),
    'phone', case when r.accept_status = 'accepted' then p.phone end,
    'whatsapp', case when r.accept_status = 'accepted' then p.whatsapp end,
    'ts', (extract(epoch from r.created_at) * 1000)::bigint) order by r.created_at desc), '[]')
  from (select * from requests where anon_id = p_anon order by created_at desc limit 100) r join providers p on p.id = r.provider_id;
$function$
