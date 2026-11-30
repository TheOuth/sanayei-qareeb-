-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_reset_password(p_code text, p_id uuid, p_password text)
-- Returns: boolean | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): f3e25043ea9799f628921aa18dbb18c8 | chars: 526

CREATE OR REPLACE FUNCTION public.admin_reset_password(p_code text, p_id uuid, p_password text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  perform assert_admin(p_code);
  if length(coalesce(p_password, '')) < 6 then raise exception 'weak'; end if;
  update providers set password_hash = crypt(p_password, gen_salt('bf')), token = encode(gen_random_bytes(24), 'hex'), login_fails = 0, locked_until = null where id = p_id;
  return true;
end $function$
