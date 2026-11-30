-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: account_self(p_id uuid, p_token text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): d87f6eef5477ff5ff137866fbd9d7cb0 | chars: 417

CREATE OR REPLACE FUNCTION public.account_self(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a accounts;
begin
  select * into a from accounts where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  update accounts set last_seen = now() where id = a.id;
  return _account_json(a);
end $function$
