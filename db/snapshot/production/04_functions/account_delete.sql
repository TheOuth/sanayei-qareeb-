-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: account_delete(p_id uuid, p_token text, p_password text, p_code text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): ea9a154f08f31582eb10eb403d41b37e | chars: 2091

CREATE OR REPLACE FUNCTION public.account_delete(p_id uuid, p_token text, p_password text, p_code text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a accounts; ec account_delete_codes;
begin
  select * into a from accounts where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if a.locked_until is not null and a.locked_until > now() then return jsonb_build_object('ok',false,'error','locked'); end if;
  if a.password_hash is null or a.password_hash <> crypt(coalesce(p_password,''), a.password_hash) then
    update accounts set login_fails = case when login_fails + 1 >= 5 then 0 else login_fails + 1 end,
      locked_until = case when login_fails + 1 >= 5 then now() + interval '15 minutes' else locked_until end where id = p_id;
    perform pg_sleep(1);
    return jsonb_build_object('ok',false,'error','wrong_password');
  end if;
  if a.email is not null and coalesce(a.email_verified,false) then
    select * into ec from account_delete_codes where account_id = p_id;
    if not found then return jsonb_build_object('ok',false,'error','no_code'); end if;
    if ec.expires_at < now() then delete from account_delete_codes where account_id = p_id; return jsonb_build_object('ok',false,'error','expired'); end if;
    if ec.attempts >= 3 then delete from account_delete_codes where account_id = p_id; return jsonb_build_object('ok',false,'error','too_many'); end if;
    if ec.code_hash <> encode(digest(trim(coalesce(p_code,'')) || p_id::text || 'adel','sha256'),'hex') then
      update account_delete_codes set attempts = attempts + 1 where account_id = p_id;
      return jsonb_build_object('ok',false,'error','wrong_code','left',2 - ec.attempts);
    end if;
  end if;
  delete from providers where account_id = p_id;
  update requests set client_account_id = null where client_account_id = p_id;
  delete from client_devices where account_id = p_id;
  delete from accounts where id = p_id;
  return jsonb_build_object('ok',true);
end $function$
