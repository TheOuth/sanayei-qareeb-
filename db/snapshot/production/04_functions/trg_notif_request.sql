-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_notif_request()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 3bebb8662805e91a9366337ddd1986a2 | chars: 458

CREATE OR REPLACE FUNCTION public.trg_notif_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sn text;
begin
  select name into sn from services where id = new.service;
  perform notif_add(new.provider_id, 'request', 'طلب خدمة جديد', 'عميل يطلب' || coalesce(' خدمة ' || sn, ' خدمة') || '. افتح طلباتك واضغط «قبول» ليصله رقمك، أو «اعتذار». سرعة ردك تظهر في ملفك.');
  return new;
end $function$
