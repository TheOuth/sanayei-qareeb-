-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: check_username(p text)
-- Returns: text | language: plpgsql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 0e32806a9b7874722cb09cb9aa832f04 | chars: 797

CREATE OR REPLACE FUNCTION public.check_username(p text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare u text := lower(trim(coalesce(p, '')));
begin
  if u !~ '^[a-z][a-z0-9_]{2,19}$' then raise exception 'invalid_username'; end if;
  -- أسماء محجوزة: صفحات الموقع وملفاته (الروابط النظيفة saqapp.net/اسم) وأسماء الإدارة
  if u = any(array['admin','administrator','support','sanayei','sanayeiqareeb','saqapp','app','help','api','null','root','www','mail','webmail','index','privacy','terms','about','login','register','static','assets','manifest','theme','styles','icon','icons','common','data','db','sw','download','dashboard','profile','settings','security','official']) then raise exception 'invalid_username'; end if;
  return u;
end $function$
