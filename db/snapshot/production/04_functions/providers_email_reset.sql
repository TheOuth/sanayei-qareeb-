-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: providers_email_reset()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 171fd8bac9e48df621c5015a25d75dc1 | chars: 317

CREATE OR REPLACE FUNCTION public.providers_email_reset()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if new.email is distinct from old.email then
    new.email_verified := false;
    delete from email_codes where provider_id = new.id;
  end if;
  return new;
end $function$
