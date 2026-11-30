-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: account_register(p_name text, p_phone text, p_email text, p_password text, p_anon text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public, extensions'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 76cd25e7c04f075ae646a3a2bf4862ce | chars: 1134

CREATE OR REPLACE FUNCTION public.account_register(p_name text, p_phone text, p_email text, p_password text, p_anon text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare ph text := norm_phone(p_phone); em text := lower(nullif(trim(coalesce(p_email,'')),'')); a accounts;
begin
  if ph is null and em is null then raise exception 'invalid_phone'; end if;
  if em is not null and em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'weak'; end if;
  perform check_full_name(p_name);
  if ph is not null and exists (select 1 from accounts where phone = ph) then raise exception 'phone_taken'; end if;
  if em is not null and exists (select 1 from accounts where lower(email) = em) then raise exception 'email_taken'; end if;
  insert into accounts(name, phone, email, password_hash) values (left(trim(p_name),80), ph, em, crypt(p_password, gen_salt('bf'))) returning * into a;
  perform _account_claim(a.id, p_anon);
  return _account_json(a);
end $function$
