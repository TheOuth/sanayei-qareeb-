-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_confirm_report(p_code text, p_days integer)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 96ecf124c64fe2a8fa2d7ec2057b0e52 | chars: 1210

CREATE OR REPLACE FUNCTION public.admin_confirm_report(p_code text, p_days integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d int := greatest(1, least(coalesce(p_days, 30), 365));
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(x order by (x->>'both')::int desc, (x->>'total')::int desc), '[]'::jsonb) from (
    select jsonb_build_object('provider_id', p.id, 'name', p.name, 'phone', p.phone, 'verified', p.verified,
      'total', count(*), 'client_done', count(*) filter (where r.status = 'done'), 'provider_done', count(*) filter (where r.prov_confirm = 'done'),
      'both', count(*) filter (where r.status = 'done' and r.prov_confirm = 'done'),
      'mismatch', count(*) filter (where (r.status = 'done' and r.prov_confirm = 'not_done') or (r.status in ('failed', 'not_agreed') and r.prov_confirm = 'done')),
      'amount', coalesce(sum(r.prov_amount) filter (where r.status = 'done' and r.prov_confirm = 'done'), 0)) x
    from requests r join providers p on p.id = r.provider_id
    where r.created_at > now() - make_interval(days => d)
    group by p.id, p.name, p.phone, p.verified) t);
end $function$
