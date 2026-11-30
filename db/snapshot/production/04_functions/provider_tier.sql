-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_tier(p providers)
-- Returns: text | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 631d28c926b5b1b325229741cae34d22 | chars: 518

CREATE OR REPLACE FUNCTION public.provider_tier(p providers)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare j int := job_count(p.id); a text := '';
begin
  a := case when j >= 100 then 'gold' when j >= 25 then 'blue' when j >= 5 then 'green' else '' end;
  if p.gray_status = 'approved' and tier_rank('gray') > tier_rank(a) then a := 'gray'; end if;
  if tier_rank(p.badge_manual) > tier_rank(a) then a := p.badge_manual; end if;
  return a;
end $function$
