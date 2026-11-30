-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_badge_decide(p_code text, p_id uuid, p_approve boolean, p_note text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): cfedc1876d48a9a98d617e1e44287395 | chars: 1051

CREATE OR REPLACE FUNCTION public.admin_badge_decide(p_code text, p_id uuid, p_approve boolean, p_note text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  if p_approve then
    update providers set gray_status = 'approved' where id = p_id;
    perform notif_add(p_id, 'badge:gray', 'تهانينا! حصلت على الشارة الرمادية', 'راجعت الإدارة ملفك واعتمدته. تظهر شارتك الآن بجانب اسمك، وأكمل 5 معاملات ناجحة للحصول على الشارة الخضراء.');
    insert into audit_log(action, provider_id, detail) values ('gray_approved', p_id, left(coalesce(p_note,''), 200));
  else
    update providers set gray_status = 'rejected' where id = p_id;
    perform notif_add(p_id, 'account', 'لم نمنحك الشارة الرمادية', coalesce(nullif(trim(p_note), ''), 'راجع بيانات ملفك وتأكد أنها صحيحة ثم تواصل مع الدعم.'));
    insert into audit_log(action, provider_id, detail) values ('gray_rejected', p_id, left(coalesce(p_note,''), 200));
  end if;
  return found;
end $function$
