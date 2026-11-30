-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: _account_claim(p_acct uuid, p_anon text)
-- Returns: void | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): fb8f926b9f3e1f7ba0b737a591aa813a | chars: 450

CREATE OR REPLACE FUNCTION public._account_claim(p_acct uuid, p_anon text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_anon is null or length(p_anon) < 8 then return; end if;
  update requests set client_account_id = p_acct where anon_id = p_anon and client_account_id is null;
  update requests set anon_id = p_anon where client_account_id = p_acct and anon_id <> p_anon;
end $function$
