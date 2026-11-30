-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: is_available(p providers)
-- Returns: boolean | language: sql | volatility: s | security_definer: False
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): c004c155f2440f6f61ff7f5907ff15e6 | chars: 590

CREATE OR REPLACE FUNCTION public.is_available(p providers)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select p.available
    and p.last_seen > now() - interval '6 hours'
    and (
      p.work_from is null or p.work_to is null or
      case when p.work_from <= p.work_to
        then (now() at time zone 'Africa/Khartoum')::time between p.work_from::time and p.work_to::time
        else (now() at time zone 'Africa/Khartoum')::time >= p.work_from::time
          or (now() at time zone 'Africa/Khartoum')::time <= p.work_to::time end);
$function$
