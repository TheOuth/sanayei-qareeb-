-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_notif_provider()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 75f1f92c73e5b006412b3c8b90645753 | chars: 868

CREATE OR REPLACE FUNCTION public.trg_notif_provider()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status is distinct from old.status then
    if new.status = 'approved' then perform notif_add(new.id, 'account', 'تم قبول حسابك', 'أهلًا بك! ملفك ظاهر الآن للزبائن. فعّل "أنا متاح الآن" لتصلك الطلبات.');
    elsif new.status = 'rejected' then perform notif_add(new.id, 'account', 'لم يُقبل حسابك', 'تواصل مع الدعم لمعرفة السبب وتصحيح بياناتك.');
    elsif new.status = 'suspended' then perform notif_add(new.id, 'account', 'تم إيقاف حسابك مؤقتًا', 'تواصل مع الدعم لمعرفة التفاصيل.');
    end if;
  end if;
  if new.verified and not old.verified then
    perform notif_add(new.id, 'verify', 'تم توثيق هويتك', 'حصلت على علامة التوثيق. سيراها الزبائن بجانب اسمك.');
  end if;
  return new;
end $function$
