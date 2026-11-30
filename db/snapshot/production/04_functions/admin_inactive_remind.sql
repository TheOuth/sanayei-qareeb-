-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_inactive_remind(p_code text, p_id uuid)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 922cc892c96599fad43dbaec06eba23d | chars: 988

CREATE OR REPLACE FUNCTION public.admin_inactive_remind(p_code text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; d int;
begin
  perform assert_admin(p_code);
  select * into pr from providers where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if pr.inactive_reminded_at is not null and pr.inactive_reminded_at > now() - interval '3 days' then raise exception 'remind_cooldown'; end if;
  d := floor(extract(epoch from now() - pr.last_seen) / 86400);
  update providers set inactive_reminded_at = now() where id = p_id;
  perform notif_add(p_id, 'account', 'حسابك غير نشط', 'لم تدخل حسابك منذ ' || d || ' يومًا. تُحذف الحسابات غير النشطة بعد 6 أشهر؛ ادخل التطبيق لتبقى بياناتك محفوظة.');
  return jsonb_build_object('name', pr.name, 'email', case when coalesce(pr.email, '') <> '' then pr.email else null end, 'days', d, 'left', greatest(0, 180 - d));
end $function$
