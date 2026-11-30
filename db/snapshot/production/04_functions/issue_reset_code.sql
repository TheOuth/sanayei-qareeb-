-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: issue_reset_code(p_login text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 20f2129ff6183d10ba9f7a11870d34c7 | chars: 1626

CREATE OR REPLACE FUNCTION public.issue_reset_code(p_login text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; ec pw_reset_codes; code text; b bytea;
begin
  pr := _find_provider_by_login(p_login);
  if pr.id is null or pr.email is null or not coalesce(pr.email_verified, false) or pr.status = 'banned' then return jsonb_build_object('skip', true, 'why', case when pr.id is null then 'none' when pr.email is null or not coalesce(pr.email_verified,false) then 'no_verified_email' else 'other' end); end if;
  select * into ec from pw_reset_codes where provider_id = pr.id;
  if found then
    if ec.sent_at > now() - interval '60 seconds' then return jsonb_build_object('skip', true, 'why', 'wait'); end if;
    if ec.day = current_date and ec.sent_today >= 5 then return jsonb_build_object('skip', true, 'why', 'limit'); end if;
  end if;
  b := gen_random_bytes(3);
  code := lpad(((get_byte(b,0)*65536 + get_byte(b,1)*256 + get_byte(b,2)) % 1000000)::text, 6, '0');
  insert into pw_reset_codes(provider_id, code_hash, expires_at, attempts, sent_at, day, sent_today)
  values (pr.id, encode(digest(code || pr.id::text, 'sha256'), 'hex'), now() + interval '10 minutes', 0, now(), current_date, 1)
  on conflict (provider_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = now(),
    sent_today = case when pw_reset_codes.day = current_date then pw_reset_codes.sent_today + 1 else 1 end, day = current_date;
  return jsonb_build_object('email', pr.email, 'code', code);
end $function$
