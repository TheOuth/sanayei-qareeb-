-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: gen_username()
-- Returns: text | language: plpgsql | volatility: v | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): bbe5726c84ca4ec241b9de18a8d17185 | chars: 497

CREATE OR REPLACE FUNCTION public.gen_username()
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare u text; i int := 0;
begin
  loop
    u := 's' || substr(translate(md5(random()::text || clock_timestamp()::text), '0123456789abcdef', '2345679acdefghkm'), 1, 6);
    exit when not exists (select 1 from providers where username = u);
    i := i + 1; if i > 20 then u := 's' || substr(md5(random()::text), 1, 10); exit; end if;
  end loop;
  return u;
end $function$
