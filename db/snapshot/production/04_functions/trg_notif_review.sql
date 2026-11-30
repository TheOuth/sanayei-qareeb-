-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_notif_review()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): fbffc0975a200f342d6d946bd941b222 | chars: 598

CREATE OR REPLACE FUNCTION public.trg_notif_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform notif_add(new.provider_id, 'review', case when new.stars is null then 'نتيجة طلب' else 'تقييم جديد' end,
    case when new.stars is null then case when new.success then 'أغلق العميل الطلب كمُنجَز.' else 'سجّل العميل أن الخدمة لم تُنجز.' end
         else 'حصلت على ' || new.stars || ' من 5 نجوم' || case when coalesce(new.comment, '') <> '' then ': «' || left(new.comment, 120) || '»' else '.' end end);
  return new;
end $function$
