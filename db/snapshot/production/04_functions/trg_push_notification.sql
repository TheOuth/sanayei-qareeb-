-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_push_notification()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 7a1c903a6cf8f0eb9479d357c103829b | chars: 667

CREATE OR REPLACE FUNCTION public.trg_push_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare sec text;
begin
  select v into sec from push_cfg where k = 'secret';
  perform net.http_post(
    url := 'https://pwqtvixjkpvyajqmfqpa.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', sec),
    body := jsonb_build_object('provider_id', new.provider_id, 'title', new.title, 'body', new.body, 'kind', new.kind),
    timeout_milliseconds := 5000);
  return new;
exception when others then
  return new;
end $function$
