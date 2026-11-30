-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_commission()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): e1a2635d49da8b3a253c74e0d12b450c | chars: 793

CREATE OR REPLACE FUNCTION public.trg_commission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare amt numeric; n int;
begin
  perform notif_add(new.provider_id, 'completed', 'تهانينا! أكملت خدمة جديدة', 'أكمل المزيد من الخدمات للحصول على شارة أعلى وكسب ثقة الزبائن.');
  select coalesce(nullif((select value from app_settings where key = 'commission_fixed'), ''), '0')::numeric into amt;
  if amt > 0 then
    insert into commissions(provider_id, request_id, amount) values (new.provider_id, new.id, amt) on conflict (request_id) do nothing;
    get diagnostics n = row_count;
    if n > 0 then perform notif_add(new.provider_id, 'commission', 'رسالة من الإدارة', 'اضغط لقراءة الرسالة.'); end if;
  end if;
  return new;
end $function$
