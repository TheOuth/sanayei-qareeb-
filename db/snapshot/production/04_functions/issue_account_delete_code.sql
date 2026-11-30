-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: issue_account_delete_code(p_id uuid, p_token text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 7281503db4dba34166ee9a8de71035af | chars: 1474

CREATE OR REPLACE FUNCTION public.issue_account_delete_code(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a accounts; ec account_delete_codes; code text; b bytea;
begin
  select * into a from accounts where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if a.email is null or not coalesce(a.email_verified,false) then raise exception 'no_verified_email'; end if;
  select * into ec from account_delete_codes where account_id = p_id;
  if found then
    if ec.sent_at > now() - interval '60 seconds' then raise exception 'wait'; end if;
    if ec.day = current_date and ec.sent_today >= 5 then raise exception 'limit'; end if;
  end if;
  b := gen_random_bytes(2);
  code := lpad(((get_byte(b,0)*256 + get_byte(b,1)) % 10000)::text, 4, '0');
  insert into account_delete_codes(account_id, code_hash, expires_at, attempts, sent_at, day, sent_today)
  values (p_id, encode(digest(code || p_id::text || 'adel','sha256'),'hex'), now() + interval '10 minutes', 0, now(), current_date, 1)
  on conflict (account_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = now(),
    sent_today = case when account_delete_codes.day = current_date then account_delete_codes.sent_today + 1 else 1 end, day = current_date;
  return jsonb_build_object('email', a.email, 'code', code);
end $function$
