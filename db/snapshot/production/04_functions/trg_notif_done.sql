-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_notif_done()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 4515fa63134a14fd4bd169e8c5968057 | chars: 1191

CREATE OR REPLACE FUNCTION public.trg_notif_done()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare sn text; jc int; tname text; tid text;
begin
  if new.status = 'done' and old.status is distinct from 'done' then
    select name into sn from services where id = new.service;
    perform notif_add(new.provider_id, 'confirm', 'العميل أكّد إتمام الخدمة', 'أكّد العميل أنك أنجزت' || coalesce(' خدمة ' || sn, ' الخدمة') || '. ادخل لوحتك وأكّد العمل وأدخل المبلغ ليُحتسب في شارتك.');
  end if;
  if new.prov_confirm = 'done' and old.prov_confirm is distinct from 'done' then
    jc := job_count(new.provider_id);
    if jc in (5, 25, 100) then
      tid := case jc when 5 then 'green' when 25 then 'blue' else 'gold' end;
      tname := tier_name_ar(tid);
      if not exists (select 1 from notifications where provider_id = new.provider_id and kind like 'badge%' and title like '%الشارة ' || tname || '%') then
        perform notif_add(new.provider_id, 'badge:' || tid, 'مبروك الشارة ' || tname, 'أكملت ' || jc || ' معاملة ناجحة وحصلت على الشارة ' || tname || '. استمر!');
      end if;
    end if;
  end if;
  return new;
end $function$
