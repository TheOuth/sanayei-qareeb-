-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: _find_provider_by_login(p_login text)
-- Returns: providers | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 1c5c1f73831b4a0b4b810ec53d0bb4f5 | chars: 631

CREATE OR REPLACE FUNCTION public._find_provider_by_login(p_login text)
 RETURNS providers
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; idf text := lower(trim(coalesce(p_login, ''))); ph text;
begin
  if idf like '%@%' then select * into pr from providers where lower(email) = idf and email_verified order by created_at limit 1;
  elsif idf ~ '^\+?[0-9 ]+$' then ph := norm_phone(idf); select * into pr from providers where phone = ph;
  else select * into pr from providers where lower(username) = ltrim(idf, '@');
  end if;
  return pr;
end $function$
