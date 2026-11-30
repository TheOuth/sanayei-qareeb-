-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_stalled(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 6db66350cbdc5a097ec2578b47a1f1d3 | chars: 806

CREATE OR REPLACE FUNCTION public.admin_stalled(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'provider_id', p.id, 'provider', p.name, 'phone', p.phone, 'service', q.service,
      'days', floor(extract(epoch from now() - coalesce(q.accepted_at, q.created_at)) / 86400), 'stage', q.stall_stage, 'prov_confirm', q.prov_confirm, 'reminded_at', q.reminded_at)
      order by coalesce(q.accepted_at, q.created_at))
    from requests q join providers p on p.id = q.provider_id
    where q.accept_status = 'accepted' and q.status = 'new' and coalesce(q.accepted_at, q.created_at) < now() - interval '3 days'), '[]'::jsonb);
end $function$
