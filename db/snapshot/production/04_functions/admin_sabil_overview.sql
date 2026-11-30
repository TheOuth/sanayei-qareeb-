-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_sabil_overview(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): aab6b7b3d5181b3d73c8e32a6573f223 | chars: 1071

CREATE OR REPLACE FUNCTION public.admin_sabil_overview(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return jsonb_build_object(
    'accounts', (select count(*) from accounts),
    'clients_only', (select count(*) from accounts a where not exists (select 1 from providers p where p.account_id = a.id)),
    'providers', (select count(*) from accounts a where exists (select 1 from providers p where p.account_id = a.id)),
    'with_email', (select count(*) from accounts where email is not null),
    'new_7d', (select count(*) from accounts where created_at > now() - interval '7 days'),
    'active_7d', (select count(*) from accounts where last_seen > now() - interval '7 days'),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'n', n) order by d) from (
        select (created_at at time zone 'Africa/Khartoum')::date d, count(*) n from accounts where created_at > now() - interval '14 days' group by 1) s), '[]'::jsonb));
end $function$
