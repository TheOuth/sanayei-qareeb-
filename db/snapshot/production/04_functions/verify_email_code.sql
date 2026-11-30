-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: verify_email_code(p_id uuid, p_token text, p_code text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 80010cc1a0588df547c655890ab21267 | chars: 1299

CREATE OR REPLACE FUNCTION public.verify_email_code(p_id uuid, p_token text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; ec email_codes;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  select * into ec from email_codes where provider_id = p_id;
  if not found or ec.email is distinct from pr.email then return jsonb_build_object('ok', false, 'error', 'no_code'); end if;
  if ec.expires_at < now() then delete from email_codes where provider_id = p_id; return jsonb_build_object('ok', false, 'error', 'expired'); end if;
  if ec.attempts >= 3 then delete from email_codes where provider_id = p_id; return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  if ec.code_hash = encode(digest(trim(coalesce(p_code, '')) || p_id::text, 'sha256'), 'hex') then
    update providers set email_verified = true where id = p_id;
    delete from email_codes where provider_id = p_id;
    return jsonb_build_object('ok', true);
  end if;
  update email_codes set attempts = attempts + 1 where provider_id = p_id;
  return jsonb_build_object('ok', false, 'error', 'wrong', 'left', 2 - ec.attempts);
end $function$
