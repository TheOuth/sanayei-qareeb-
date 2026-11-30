-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_remind_commission(p_code text, p_id uuid)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 9877850a64d9071cf43b33ac5a20c361 | chars: 858

CREATE OR REPLACE FUNCTION public.admin_remind_commission(p_code text, p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tot numeric;
begin
  perform assert_admin(p_code);
  select coalesce(sum(amount),0) into tot from commissions where provider_id = p_id and status = 'due';
  if tot <= 0 then raise exception 'nothing_due'; end if;
  if exists (select 1 from notifications where provider_id = p_id and kind = 'commission' and title like 'تذكير%' and created_at > now() - interval '6 hours') then
    raise exception 'remind_cooldown';
  end if;
  perform notif_add(p_id, 'commission', 'تذكير: عمولة مستحقة للإدارة',
    'لديك عمولة مستحقة بقيمة ' || round(tot) || ' جنيه. فضلًا سدّدها وأرسل الإشعار للإدارة حتى تبقى شارتك وظهورك كما هما. اضغط لعرض التفاصيل.');
  return true;
end $function$
