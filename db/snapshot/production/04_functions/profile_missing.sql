-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: profile_missing(p providers)
-- Returns: jsonb | language: sql | volatility: i | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 2613dd2e00d27dd6c3141b2a3a71dd2d | chars: 689

CREATE OR REPLACE FUNCTION public.profile_missing(p providers)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select to_jsonb(array_remove(array[
    case when coalesce(p.photo, '') = '' then 'photo' end,
    case when length(trim(coalesce(p.bio, ''))) < 20 then 'bio' end,
    case when length(trim(coalesce(p.hood, ''))) = 0 then 'hood' end,
    case when coalesce(p.price, 0) <= 0 then 'price' end,
    case when coalesce(p.price, 0) > 0 and coalesce(p.price_max, 0) < p.price then 'price_max' end,
    case when coalesce(p.experience, 0) <= 0 then 'experience' end,
    case when p.password_hash is null then 'password' end
  ], null)) $function$
