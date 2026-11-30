-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_nudge_stalled(p_code text, p_request uuid)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 2c1d68e3715c97f464159a25fee8a70b | chars: 1032

CREATE OR REPLACE FUNCTION public.admin_nudge_stalled(p_code text, p_request uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare rq requests; pn text;
begin
  perform assert_admin(p_code);
  select * into rq from requests where id = p_request and accept_status = 'accepted' and status = 'new';
  if not found then raise exception 'not_found'; end if;
  if rq.reminded_at is not null and rq.reminded_at > now() - interval '6 hours' then raise exception 'remind_cooldown'; end if;
  update requests set reminded_at = now() where id = rq.id;
  select name into pn from providers where id = rq.provider_id;
  perform notif_add(rq.provider_id, 'request', 'تذكير من الإدارة: طلب معلّق', 'لديك طلب مقبول لم يُؤكَّد بعد. أكّد إنجازه من لوحتك أو أخبرنا إن لم تتفقا.');
  perform _push_client(rq.anon_id, 'تذكير: هل نُفّذت الخدمة؟', 'هل نُفّذت الخدمة مع ' || coalesce(pn, 'الصنايعي') || '؟ افتح «طلباتي» وأكّد الإنجاز أو أخبرنا بما حدث.');
  return true;
end $function$
