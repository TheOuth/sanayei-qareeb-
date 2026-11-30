-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: check_full_name(t text)
-- Returns: text | language: plpgsql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 2dca5d98f0850d9291a76843cce80614 | chars: 465

CREATE OR REPLACE FUNCTION public.check_full_name(t text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare n text := regexp_replace(trim(coalesce(t,'')), '\s+', ' ', 'g'); parts text[];
begin
  parts := string_to_array(n, ' ');
  if coalesce(array_length(parts,1),0) < 4 or length(n) > 80 or exists (select 1 from unnest(parts) x where length(x) < 2) then raise exception 'full_name'; end if;
  return n;
end $function$
