-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: register_client_device(p_anon text, p_fcm text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 2bc22c3c5f95298e88393696f41da950 | chars: 567

CREATE OR REPLACE FUNCTION public.register_client_device(p_anon text, p_fcm text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if length(coalesce(p_anon, '')) < 8 or length(coalesce(p_fcm, '')) < 20 or length(p_fcm) > 400 then raise exception 'invalid'; end if;
  perform rate_hit('cdev:' || p_anon, 20, 3600);
  insert into client_devices(fcm, anon_id, updated_at) values (p_fcm, p_anon, now())
  on conflict (fcm) do update set anon_id = excluded.anon_id, updated_at = now();
  return true;
end $function$
