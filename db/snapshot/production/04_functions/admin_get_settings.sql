-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_get_settings(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 603b6b4a103ed0bff85d653c26800992 | chars: 552

CREATE OR REPLACE FUNCTION public.admin_get_settings(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return app_config() || jsonb_build_object('pay_methods', _pay_methods()) || coalesce((select jsonb_object_agg(key, value) from app_settings where key in ('commission_text', 'commission_account_no', 'commission_account_name', 'commission_whatsapp', 'closed_states', 'legal_privacy', 'legal_terms', 'legal_updated')), '{}'::jsonb);
end $function$
