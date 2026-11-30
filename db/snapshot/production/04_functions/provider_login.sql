-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_login(p_phone text, p_password text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 6b7f6e7c7278183f14decc455ec57476 | chars: 1546

CREATE OR REPLACE FUNCTION public.provider_login(p_phone text, p_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; idf text := lower(trim(coalesce(p_phone, ''))); ph text;
begin
  if idf like '%@%' then
    select * into pr from providers where lower(email) = idf order by email_verified desc limit 1;
  elsif idf ~ '^\+?[0-9 ]+$' then
    ph := norm_phone(idf);
    select * into pr from providers where phone = ph;
  else
    select * into pr from providers where lower(username) = ltrim(idf, '@');
  end if;
  if not found then perform pg_sleep(1.5); return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
  if pr.locked_until is not null and pr.locked_until > now() then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  if pr.password_hash is null then return jsonb_build_object('ok', false, 'error', 'no_password'); end if;
  if pr.password_hash = crypt(coalesce(p_password, ''), pr.password_hash) then
    update providers set login_fails = 0, locked_until = null, last_seen = now() where id = pr.id;
    return jsonb_build_object('ok', true, 'id', pr.id, 'token', pr.token);
  end if;
  update providers set login_fails = case when login_fails + 1 >= 5 then 0 else login_fails + 1 end,
    locked_until = case when login_fails + 1 >= 5 then now() + interval '15 minutes' else locked_until end where id = pr.id;
  perform pg_sleep(1);
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $function$
