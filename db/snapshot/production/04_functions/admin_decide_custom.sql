-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_decide_custom(p_code text, p_id uuid, p_action text, p_name text, p_icon text, p_cat text, p_existing text, p_note text, p_suggest text)
-- Returns: text | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 85676a90843b5b00499142884fbd851f | chars: 1918

CREATE OR REPLACE FUNCTION public.admin_decide_custom(p_code text, p_id uuid, p_action text, p_name text DEFAULT NULL::text, p_icon text DEFAULT NULL::text, p_cat text DEFAULT NULL::text, p_existing text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_suggest text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c custom_services; sid text;
begin
  perform assert_admin(p_code);
  select * into c from custom_services where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if p_action = 'approve' then
    if nullif(p_existing, '') is not null then
      if not exists (select 1 from services where id = p_existing) then raise exception 'not_found'; end if;
      sid := p_existing;
    else
      sid := admin_save_service(p_code, '', coalesce(nullif(trim(p_name), ''), c.name), p_icon, true, p_cat);
    end if;
    update providers set services = array_append(services, sid) where id = c.provider_id and not (sid = any(services));
    update custom_services set status = 'approved', service_id = sid, admin_note = left(coalesce(p_note, ''), 200), decided_at = now() where id = p_id;
    perform notif_add(c.provider_id, 'service', 'تمت الموافقة على خدمتك', 'أضفنا «' || (select name from services where id = sid) || '» إلى خدماتك، وتظهر الآن للزبائن.');
  elsif p_action = 'reject' then
    update custom_services set status = 'rejected', admin_note = left(coalesce(p_note, ''), 200), suggest = left(coalesce(p_suggest, ''), 100), decided_at = now() where id = p_id;
    perform notif_add(c.provider_id, 'service', 'لم نقبل خدمة «' || left(c.name, 40) || '»',
      coalesce(nullif(trim(p_note), ''), 'هذه الخدمة غير مناسبة حاليًا.') || case when coalesce(trim(p_suggest), '') <> '' then ' نقترح عليك: ' || trim(p_suggest) else '' end);
  else
    raise exception 'invalid';
  end if;
  return sid;
end $function$
