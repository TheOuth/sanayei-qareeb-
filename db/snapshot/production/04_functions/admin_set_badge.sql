-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_set_badge(p_code text, p_id uuid, p_tier text, p_reason text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 0416ceb76c6b0dc452f564b7b64c4157 | chars: 1672

CREATE OR REPLACE FUNCTION public.admin_set_badge(p_code text, p_id uuid, p_tier text, p_reason text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers; old_t text; new_t text; nm text;
begin
  perform assert_admin(p_code);
  if coalesce(p_tier, '') not in ('', 'gray', 'green', 'blue', 'gold') then raise exception 'invalid'; end if;
  select * into pr from providers where id = p_id;
  if not found then raise exception 'not_found'; end if;
  old_t := provider_tier(pr);
  update providers set badge_manual = coalesce(p_tier, ''), badge_reason = case when coalesce(p_tier, '') = '' then '' else left(coalesce(p_reason, ''), 200) end,
    gray_status = case when p_tier = 'gray' then 'approved' else gray_status end where id = p_id;
  select * into pr from providers where id = p_id;
  new_t := provider_tier(pr);
  insert into audit_log(action, provider_id, detail) values ('badge_manual', p_id, coalesce(nullif(p_tier,''), 'إزالة') || ' - ' || left(coalesce(p_reason,''), 150));
  if tier_rank(new_t) > tier_rank(old_t) then
    perform notif_add(p_id, 'badge:' || new_t, 'مبروك! منحتك الإدارة الشارة ' || tier_name_ar(new_t), coalesce(nullif(trim(p_reason), ''), 'تقديرًا لمساهمتك في تحسين التطبيق. شكرًا لك!'));
  elsif tier_rank(new_t) < tier_rank(old_t) then
    perform notif_add(p_id, 'badge_down:' || coalesce(nullif(new_t, ''), 'none'), 'تم تخفيض شارتك',
      case when new_t = '' then 'أُزيلت شارتك. ' else 'أصبحت شارتك الآن ' || tier_name_ar(new_t) || '. ' end || coalesce(nullif(trim(p_reason), ''), 'للاستفسار تواصل مع الدعم.'));
  end if;
  return true;
end $function$
