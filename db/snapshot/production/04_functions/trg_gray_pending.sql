-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: trg_gray_pending()
-- Returns: trigger | language: plpgsql | volatility: v | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 1024ebc8420790720c3f5164b7dbce4c | chars: 301

CREATE OR REPLACE FUNCTION public.trg_gray_pending()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if new.gray_status = 'none' and new.status = 'approved' and profile_pct(new) >= 100 then
    new.gray_status := 'pending';
  end if;
  return new;
end $function$
