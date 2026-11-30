-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: issue_delete_code(p_id uuid, p_token text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 5c59cc45504dc66f8d0d6b2d730a3fbc | chars: 1435

CREATE OR REPLACE FUNCTION public.issue_delete_code(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pr providers; ec delete_codes; code text; b bytea;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.email is null or not coalesce(pr.email_verified,false) then raise exception 'no_verified_email'; end if;
  select * into ec from delete_codes where provider_id = p_id;
  if found then
    if ec.sent_at > now() - interval '60 seconds' then raise exception 'wait'; end if;
    if ec.day = current_date and ec.sent_today >= 5 then raise exception 'limit'; end if;
  end if;
  b := gen_random_bytes(2);
  code := lpad(((get_byte(b,0)*256 + get_byte(b,1)) % 10000)::text, 4, '0');
  insert into delete_codes(provider_id, code_hash, expires_at, attempts, sent_at, day, sent_today)
  values (p_id, encode(digest(code || p_id::text || 'del','sha256'),'hex'), now() + interval '10 minutes', 0, now(), current_date, 1)
  on conflict (provider_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = now(),
    sent_today = case when delete_codes.day = current_date then delete_codes.sent_today + 1 else 1 end, day = current_date;
  return jsonb_build_object('email', pr.email, 'code', code);
end $function$
