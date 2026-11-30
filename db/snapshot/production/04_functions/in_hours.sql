-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: in_hours(p providers)
-- Returns: boolean | language: sql | volatility: s | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 8f9be10600ff966b5a46351383fc6c3a | chars: 500

CREATE OR REPLACE FUNCTION public.in_hours(p providers)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select p.work_from is null or p.work_to is null or
    case when p.work_from <= p.work_to
      then (now() at time zone 'Africa/Khartoum')::time between p.work_from::time and p.work_to::time
      else (now() at time zone 'Africa/Khartoum')::time >= p.work_from::time
        or (now() at time zone 'Africa/Khartoum')::time <= p.work_to::time end;
$function$
