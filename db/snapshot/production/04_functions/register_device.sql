-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: register_device(p_id uuid, p_token text, p_fcm text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): df3712aee8fea846ccddcdcf5448c5b3 | chars: 616

CREATE OR REPLACE FUNCTION public.register_device(p_id uuid, p_token text, p_fcm text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  if length(coalesce(p_fcm, '')) < 20 or length(p_fcm) > 400 then raise exception 'invalid'; end if;
  insert into device_tokens(fcm, provider_id, updated_at) values (p_fcm, p_id, now())
  on conflict (fcm) do update set provider_id = excluded.provider_id, updated_at = now();
  return true;
end $function$
