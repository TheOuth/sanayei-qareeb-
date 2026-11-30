-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: check_photo(t text)
-- Returns: void | language: plpgsql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 6decb4a4ee0a016f29c8d5d12eeaf4cb | chars: 452

CREATE OR REPLACE FUNCTION public.check_photo(t text)
 RETURNS void
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(t, '') = '' then return; end if;
  if t like 'data:image/jpeg;base64,%' and length(t) <= 60000 then return; end if;
  if t like 'https://pwqtvixjkpvyajqmfqpa.supabase.co/storage/v1/object/public/avatars/%' and length(t) <= 300 then return; end if;
  raise exception 'invalid';
end $function$
