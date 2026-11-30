-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: set_password(p_id uuid, p_token text, p_new text, p_old text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): cdca76c3c81525a323fa3008dcdc901f | chars: 882

CREATE OR REPLACE FUNCTION public.set_password(p_id uuid, p_token text, p_new text, p_old text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; tk text;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if length(coalesce(p_new, '')) < 6 then raise exception 'weak'; end if;
  if pr.password_hash is not null then
    if p_old is null or pr.password_hash <> crypt(p_old, pr.password_hash) then perform pg_sleep(1); raise exception 'wrong_password'; end if;
    tk := encode(gen_random_bytes(24), 'hex');
  else
    tk := pr.token;
  end if;
  update providers set password_hash = crypt(p_new, gen_salt('bf')), token = tk where id = p_id;
  return jsonb_build_object('token', tk);
end $function$
