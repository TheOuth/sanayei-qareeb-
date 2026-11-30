-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: check_birth(p text, p_required boolean)
-- Returns: date | language: plpgsql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): af48a70a6089181b543fbe2dda3c36b3 | chars: 616

CREATE OR REPLACE FUNCTION public.check_birth(p text, p_required boolean)
 RETURNS date
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare d date;
begin
  if nullif(trim(coalesce(p, '')), '') is null then
    if p_required then raise exception 'birth_required'; end if;
    return null;
  end if;
  begin d := trim(p)::date; exception when others then raise exception 'invalid_birth'; end;
  if d > current_date or d < date '1930-01-01' then raise exception 'invalid_birth'; end if;
  if date_part('year', age(d)) < 18 then raise exception 'underage'; end if;
  return d;
end $function$
