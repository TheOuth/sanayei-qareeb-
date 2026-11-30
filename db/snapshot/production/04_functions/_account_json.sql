-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: _account_json(a accounts)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 88104d987f7e05c2ba7f3e4cee2c925a | chars: 628

CREATE OR REPLACE FUNCTION public._account_json(a accounts)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers;
begin
  select * into pr from providers where account_id = a.id order by created_at limit 1;
  return jsonb_build_object('ok', true, 'account_id', a.id, 'account_token', a.token, 'name', a.name, 'phone', a.phone, 'email', a.email,
    'email_verified', coalesce(a.email_verified,false), 'birth_date', coalesce(a.birth_date, pr.birth_date),
    'has_provider', pr.id is not null, 'provider_id', pr.id, 'provider_token', pr.token);
end $function$
