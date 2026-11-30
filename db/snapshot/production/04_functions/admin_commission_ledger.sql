-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_commission_ledger(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 5f3b14b5a7fe1e9da6fd61e7ec32265a | chars: 1684

CREATE OR REPLACE FUNCTION public.admin_commission_ledger(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(x order by (x->>'jobs')::int desc, x->>'name'), '[]'::jsonb) from (
    select jsonb_build_object('provider_id', p.id, 'name', p.name, 'phone', p.phone,
      'jobs', (select count(*) from requests r where r.provider_id = p.id and r.status = 'done' and r.prov_confirm = 'done'),
      'paid', coalesce((select sum(c.amount) from commission_payments c where c.provider_id = p.id), 0),
      'pay_count', (select count(*) from commission_payments c where c.provider_id = p.id),
      'last_paid', (select (extract(epoch from max(c.paid_at)) * 1000)::bigint from commission_payments c where c.provider_id = p.id),
      'last_seq', (select c.seq from commission_payments c where c.provider_id = p.id order by c.paid_at desc limit 1),
      'last_note', (select c.note from commission_payments c where c.provider_id = p.id order by c.paid_at desc limit 1),
      'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'seq', c.seq, 'amount', c.amount, 'note', c.note, 'ts', (extract(epoch from c.paid_at) * 1000)::bigint) order by c.paid_at desc), '[]'::jsonb)
                   from (select * from commission_payments where provider_id = p.id order by paid_at desc limit 30) c)) x
    from providers p
    where exists (select 1 from requests r where r.provider_id = p.id and r.status = 'done' and r.prov_confirm = 'done')
       or exists (select 1 from commission_payments c where c.provider_id = p.id)) t);
end $function$
