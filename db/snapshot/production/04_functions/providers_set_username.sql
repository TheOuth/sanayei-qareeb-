-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: providers_set_username()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 8f068692ad5c4ec193267d11f8734cb7 | chars: 264

CREATE OR REPLACE FUNCTION public.providers_set_username()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if new.username is null or new.username = '' then new.username := gen_username(); end if;
  return new;
end $function$
