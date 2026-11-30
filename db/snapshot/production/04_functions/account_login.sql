-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: account_login(p_login text, p_password text, p_anon text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 01b6eb4b39bc8e9384f63952ef884fa2 | chars: 1695

CREATE OR REPLACE FUNCTION public.account_login(p_login text, p_password text, p_anon text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a accounts; idf text := lower(trim(coalesce(p_login,''))); ph text;
begin
  if idf like '%@%' then select * into a from accounts where lower(email) = idf order by email_verified desc limit 1;
  elsif idf ~ '^\+?[0-9 ]+$' then ph := norm_phone(idf); select * into a from accounts where phone = ph;
  else select ac.* into a from accounts ac join providers p on p.account_id = ac.id where lower(p.username) = ltrim(idf,'@');
  end if;
  if a.id is null then perform pg_sleep(1.5); return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
  if a.locked_until is not null and a.locked_until > now() then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  if a.password_hash is null then return jsonb_build_object('ok', false, 'error', 'no_password'); end if;
  if a.password_hash = crypt(coalesce(p_password,''), a.password_hash) then
    update accounts set login_fails = 0, locked_until = null, last_seen = now() where id = a.id;
    update providers set login_fails = 0, locked_until = null, last_seen = now() where account_id = a.id;
    perform _account_claim(a.id, p_anon);
    return _account_json(a);
  end if;
  update accounts set login_fails = case when login_fails + 1 >= 5 then 0 else login_fails + 1 end,
    locked_until = case when login_fails + 1 >= 5 then now() + interval '15 minutes' else locked_until end where id = a.id;
  perform pg_sleep(1);
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $function$
