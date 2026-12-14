-- v50: تقوية الأمان
-- 1) عنوان العميل: لا نثق بأول قيمة في x-forwarded-for (يزوّرها المهاجم)
create or replace function public.client_ip() returns text language sql stable as $$
  select coalesce(
    nullif(trim(current_setting('request.headers', true)::json->>'cf-connecting-ip'), ''),
    nullif(trim(current_setting('request.headers', true)::json->>'x-real-ip'), ''),
    nullif(trim((regexp_split_to_array(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for',''), '\s*,\s*'))[
      array_length(regexp_split_to_array(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for',''), '\s*,\s*'),1)]), ''),
    'unknown')
$$;

-- 2) تسجيل الحسابات: حد للتسجيل من نفس العنوان
create or replace function public.account_register(p_name text, p_phone text, p_email text, p_password text, p_anon text default null)
 returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $function$
declare ph text := norm_phone(p_phone); em text := lower(nullif(trim(coalesce(p_email,'')),'')); a accounts;
begin
  if client_ip() <> 'unknown' then perform rate_hit('areg:' || client_ip(), 10, 3600); end if;
  if ph is null and em is null then raise exception 'invalid_phone'; end if;
  if em is not null and em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'weak'; end if;
  perform check_full_name(p_name);
  if ph is not null and exists (select 1 from accounts where phone = ph) then raise exception 'phone_taken'; end if;
  if em is not null and exists (select 1 from accounts where lower(email) = em) then raise exception 'email_taken'; end if;
  insert into accounts(name, phone, email, password_hash) values (left(trim(p_name),80), ph, em, crypt(p_password, gen_salt('bf'))) returning * into a;
  perform _account_claim(a.id, p_anon);
  return _account_json(a);
end $function$;

-- 3) دوال المحفزات لا تُستدعى من الخارج
do $$ declare r record; begin
  for r in select oid::regprocedure as f from pg_proc where pronamespace='public'::regnamespace and proname like 'trg\_%' loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.f);
  end loop;
end $$;

-- 4) سحب صلاحيات الجداول المباشرة (الوصول عبر الدوال فقط)
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
