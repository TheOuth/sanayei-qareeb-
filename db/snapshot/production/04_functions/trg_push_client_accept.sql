-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_push_client_accept()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 6519ab7dc238ae7a17c337a899938821 | chars: 922

CREATE OR REPLACE FUNCTION public.trg_push_client_accept()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare sec text; pn text; sn text;
begin
  select v into sec from push_cfg where k = 'secret';
  select name into pn from providers where id = new.provider_id;
  select name into sn from services where id = new.service;
  perform net.http_post(
    url := 'https://pwqtvixjkpvyajqmfqpa.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', sec),
    body := jsonb_build_object('anon_id', new.anon_id, 'title', 'قبل ' || coalesce(pn, 'الصنايعي') || ' طلبك', 'body', 'تواصل معه الآن للاتفاق على السعر والموعد' || coalesce(' (' || sn || ')', '') || '.', 'kind', 'client_accept'),
    timeout_milliseconds := 5000);
  return new;
exception when others then
  return new;
end $function$
