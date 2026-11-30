-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_check_price()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 80d443a5c4d90999ffb70501277aca3d | chars: 676

CREATE OR REPLACE FUNCTION public.trg_check_price()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare fl bigint := coalesce(nullif((select value from app_settings where key = 'price_floor'), ''), '10000')::bigint;
        cp bigint := coalesce(nullif((select value from app_settings where key = 'price_cap'), ''), '1000000')::bigint;
begin
  if tg_op = 'INSERT' or new.price is distinct from old.price or new.price_max is distinct from old.price_max then
    if new.price < fl or new.price > cp or new.price_max < fl or new.price_max > cp then raise exception 'price_range'; end if;
  end if;
  return new;
end $function$
