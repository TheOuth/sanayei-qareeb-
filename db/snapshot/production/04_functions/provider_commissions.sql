-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_commissions(p_id uuid, p_token text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 1b71fd334e6166cd70dc6de7dee25906 | chars: 1638

CREATE OR REPLACE FUNCTION public.provider_commissions(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare amt numeric; txt text; m jsonb;
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  select coalesce(nullif((select value from app_settings where key = 'commission_fixed'), ''), '0')::numeric into amt;
  select coalesce((select value from app_settings where key = 'commission_text'), '') into txt;
  m := coalesce((select jsonb_agg(x) from jsonb_array_elements(_pay_methods()) x where coalesce((x->>'on')::boolean, false) and coalesce(x->>'account_no','') <> ''), '[]'::jsonb);
  return jsonb_build_object(
    'due', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'amount', c.amount, 'service', coalesce(s.name, 'خدمة'), 'ts', (extract(epoch from c.created_at) * 1000)::bigint) order by c.created_at desc)
        from commissions c join requests r on r.id = c.request_id left join services s on s.id = r.service where c.provider_id = p_id and c.status = 'due'), '[]'::jsonb),
    'total', coalesce((select sum(amount) from commissions where provider_id = p_id and status = 'due'), 0),
    'amount', amt,
    'text', txt,
    'methods', m,
    'account_no', coalesce((select value from app_settings where key = 'commission_account_no'), ''),
    'account_name', coalesce((select value from app_settings where key = 'commission_account_name'), ''),
    'whatsapp', coalesce((select value from app_settings where key = 'commission_whatsapp'), ''));
end $function$
