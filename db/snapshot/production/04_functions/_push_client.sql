-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: _push_client(p_anon text, p_title text, p_body text)
-- Returns: void | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 99fcdc0a0b3c3e84248988322343bbde | chars: 656

CREATE OR REPLACE FUNCTION public._push_client(p_anon text, p_title text, p_body text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare sec text;
begin
  select v into sec from push_cfg where k = 'secret';
  perform net.http_post(url := 'https://pwqtvixjkpvyajqmfqpa.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', sec),
    body := jsonb_build_object('anon_id', p_anon, 'title', p_title, 'body', p_body, 'kind', 'client_accept'),
    timeout_milliseconds := 5000);
exception when others then null;
end $function$
