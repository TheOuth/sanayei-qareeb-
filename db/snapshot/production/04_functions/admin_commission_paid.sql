-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_commission_paid(p_code text, p_id uuid, p_all boolean)
-- Returns: integer | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): fd180f1b10874f96df20f3c83e40a008 | chars: 965

CREATE OR REPLACE FUNCTION public.admin_commission_paid(p_code text, p_id uuid, p_all boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int; pid uuid;
begin
  perform assert_admin(p_code);
  select provider_id into pid from commissions where id = p_id;
  if p_all then
    update commissions set status = 'paid', paid_at = now() where provider_id = pid and status = 'due';
  else
    update commissions set status = 'paid', paid_at = now() where id = p_id and status = 'due';
  end if;
  get diagnostics n = row_count;
  if n > 0 and pid is not null then
    insert into audit_log(action, provider_id, detail) values ('commission_paid', pid, n || ' عمولة');
    perform notif_add(pid, 'commission_thanks', 'شكرًا لك، وصلتنا عمولتك 💙',
      'تم استلام العمولة وتأكيدها. نقدّر التزامك وأمانتك، ونتمنى لك المزيد من النجاح والخدمات المكتملة. استمر!');
  end if;
  return n;
end $function$
