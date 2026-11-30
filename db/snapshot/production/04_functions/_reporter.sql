-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: _reporter(p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): b00dd8301fa2320b4ae76d6cee086b8f | chars: 825

CREATE OR REPLACE FUNCTION public._reporter(p_acc uuid, p_acc_token text, p_pid uuid, p_ptoken text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a accounts; p providers;
begin
  if p_acc is not null and p_acc_token is not null then
    select * into a from accounts where id = p_acc and token = p_acc_token;
    if found then return jsonb_build_object('account_id', a.id, 'name', a.name, 'email', a.email, 'kind', 'account'); end if;
  end if;
  if p_pid is not null and p_ptoken is not null then
    select * into p from providers where id = p_pid and token = p_ptoken;
    if found then return jsonb_build_object('account_id', p.account_id, 'provider_id', p.id, 'name', p.name, 'email', p.email, 'kind', 'provider'); end if;
  end if;
  return null;
end $function$
