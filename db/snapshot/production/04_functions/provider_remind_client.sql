-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_remind_client(p_id uuid, p_token text, p_request uuid)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 003dc5d4b5b51c2774c9abc9ac9978b7 | chars: 1686

CREATE OR REPLACE FUNCTION public.provider_remind_client(p_id uuid, p_token text, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare rq requests; sec text; pn text; sn text;
begin
  if not exists (select 1 from providers where id = p_id and token = p_token and status <> 'banned') then raise exception 'forbidden'; end if;
  select * into rq from requests where id = p_request and provider_id = p_id and accept_status = 'accepted' for update;
  if not found then raise exception 'not_found'; end if;
  if rq.status <> 'new' then return jsonb_build_object('ok', false, 'state', 'closed'); end if;
  if rq.reminded_at is not null and rq.reminded_at > now() - interval '6 hours' then return jsonb_build_object('ok', false, 'state', 'too_soon'); end if;
  update requests set reminded_at = now() where id = rq.id;
  select value into sec from (select v as value from push_cfg where k = 'secret') x;
  select name into pn from providers where id = p_id; select name into sn from services where id = rq.service;
  perform net.http_post(url := 'https://pwqtvixjkpvyajqmfqpa.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', sec),
    body := jsonb_build_object('anon_id', rq.anon_id, 'title', 'هل انتهت الخدمة؟', 'body', coalesce(pn, 'الصنايعي') || ' ينتظر تأكيدك' || coalesce(' لخدمة ' || sn, '') || '. افتح «طلباتي» وأكّد الإنجاز أو أخبرنا بما حدث.', 'kind', 'client_accept'),
    timeout_milliseconds := 5000);
  return jsonb_build_object('ok', true);
exception when others then
  return jsonb_build_object('ok', true);
end $function$
