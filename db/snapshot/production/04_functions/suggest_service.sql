-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: suggest_service(p_id uuid, p_token text, p_name text, p_note text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 64a5600e118f6ae55059b111ba885413 | chars: 889

CREATE OR REPLACE FUNCTION public.suggest_service(p_id uuid, p_token text, p_name text, p_note text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare nm text := left(trim(coalesce(p_name, '')), 40);
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  if length(nm) < 2 then raise exception 'invalid'; end if;
  if (select count(*) from custom_services where provider_id = p_id and status = 'pending') >= 3 then raise exception 'limit'; end if;
  if exists (select 1 from custom_services where provider_id = p_id and status = 'pending' and lower(name) = lower(nm)) then raise exception 'already'; end if;
  insert into custom_services(provider_id, name, note) values (p_id, nm, left(coalesce(p_note, ''), 200));
  return true;
end $function$
