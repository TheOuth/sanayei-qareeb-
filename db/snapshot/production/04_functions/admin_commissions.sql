-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_commissions(p_code text, p_status text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 4f38a1043c470ddae07890a333734b48 | chars: 812

CREATE OR REPLACE FUNCTION public.admin_commissions(p_code text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'provider_id', c.provider_id, 'provider_name', p.name, 'phone', p.phone, 'service', coalesce(s.name, 'خدمة'), 'amount', c.amount, 'status', c.status,
      'ts', (extract(epoch from c.created_at) * 1000)::bigint) order by c.created_at desc)
    from (select * from commissions where coalesce(p_status, '') = '' or status = p_status order by created_at desc limit 300) c
    join providers p on p.id = c.provider_id join requests r on r.id = c.request_id left join services s on s.id = r.service), '[]'::jsonb);
end $function$
