-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_confirm_request(p_id uuid, p_token text, p_request uuid, p_done boolean, p_amount numeric)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): d4477bc19292a95351f4abbb5a56116e | chars: 790

CREATE OR REPLACE FUNCTION public.provider_confirm_request(p_id uuid, p_token text, p_request uuid, p_done boolean, p_amount numeric)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token and status <> 'banned') then raise exception 'forbidden'; end if;
  update requests set prov_confirm = case when p_done then 'done' else 'not_done' end,
      prov_amount = case when p_done and p_amount is not null and p_amount >= 0 then round(least(p_amount, 1000000000)) else null end,
      prov_at = now()
    where id = p_request and provider_id = p_id and accept_status = 'accepted';
  if not found then raise exception 'not_found'; end if;
  return true;
end $function$
