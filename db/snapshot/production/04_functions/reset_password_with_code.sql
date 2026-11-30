-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: reset_password_with_code(p_login text, p_code text, p_new text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 0bbbf03d5c10c649f2720b9f180853e0 | chars: 1628

CREATE OR REPLACE FUNCTION public.reset_password_with_code(p_login text, p_code text, p_new text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; ec pw_reset_codes; tk text;
begin
  if length(coalesce(p_new, '')) < 6 then return jsonb_build_object('ok', false, 'error', 'weak'); end if;
  pr := _find_provider_by_login(p_login);
  if pr.id is null then perform pg_sleep(1.5); return jsonb_build_object('ok', false, 'error', 'no_code'); end if;
  select * into ec from pw_reset_codes where provider_id = pr.id;
  if not found then perform pg_sleep(1); return jsonb_build_object('ok', false, 'error', 'no_code'); end if;
  if ec.expires_at < now() then delete from pw_reset_codes where provider_id = pr.id; return jsonb_build_object('ok', false, 'error', 'expired'); end if;
  if ec.attempts >= 5 then delete from pw_reset_codes where provider_id = pr.id; return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  if ec.code_hash <> encode(digest(trim(coalesce(p_code, '')) || pr.id::text, 'sha256'), 'hex') then
    update pw_reset_codes set attempts = attempts + 1 where provider_id = pr.id;
    perform pg_sleep(1);
    return jsonb_build_object('ok', false, 'error', 'wrong', 'left', 4 - ec.attempts);
  end if;
  tk := encode(gen_random_bytes(24), 'hex');
  update providers set password_hash = crypt(p_new, gen_salt('bf')), token = tk, login_fails = 0, locked_until = null where id = pr.id;
  delete from pw_reset_codes where provider_id = pr.id;
  return jsonb_build_object('ok', true, 'id', pr.id, 'token', tk);
end $function$
