-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: delete_account(p_id uuid, p_token text, p_password text, p_code text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): e1a4d058e0ae47571124d94e30ed0074 | chars: 1885

CREATE OR REPLACE FUNCTION public.delete_account(p_id uuid, p_token text, p_password text, p_code text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; ec delete_codes;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.locked_until is not null and pr.locked_until > now() then return jsonb_build_object('ok',false,'error','locked'); end if;
  if pr.password_hash is null or pr.password_hash <> crypt(coalesce(p_password,''), pr.password_hash) then
    update providers set login_fails = case when login_fails + 1 >= 5 then 0 else login_fails + 1 end,
      locked_until = case when login_fails + 1 >= 5 then now() + interval '15 minutes' else locked_until end where id = p_id;
    perform pg_sleep(1);
    return jsonb_build_object('ok',false,'error','wrong_password');
  end if;
  if pr.email is not null and coalesce(pr.email_verified,false) then
    select * into ec from delete_codes where provider_id = p_id;
    if not found then return jsonb_build_object('ok',false,'error','no_code'); end if;
    if ec.expires_at < now() then delete from delete_codes where provider_id = p_id; return jsonb_build_object('ok',false,'error','expired'); end if;
    if ec.attempts >= 3 then delete from delete_codes where provider_id = p_id; return jsonb_build_object('ok',false,'error','too_many'); end if;
    if ec.code_hash <> encode(digest(trim(coalesce(p_code,'')) || p_id::text || 'del','sha256'),'hex') then
      update delete_codes set attempts = attempts + 1 where provider_id = p_id;
      return jsonb_build_object('ok',false,'error','wrong_code','left',2 - ec.attempts);
    end if;
  end if;
  delete from providers where id = p_id;
  return jsonb_build_object('ok',true);
end $function$
