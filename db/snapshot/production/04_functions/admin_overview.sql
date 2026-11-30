-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_overview(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 539c1b2634775d8327b97e9e094b42ab | chars: 2388

CREATE OR REPLACE FUNCTION public.admin_overview(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare today date := (now() at time zone 'Africa/Khartoum')::date;
begin
  perform assert_admin(p_code);
  return jsonb_build_object(
    'approved', (select count(*) from providers where status = 'approved'),
    'pending', (select count(*) from providers where status = 'pending'),
    'suspended', (select count(*) from providers where status = 'suspended'),
    'rejected', (select count(*) from providers where status = 'rejected'),
    'available_now', (select count(*) from providers p where p.status = 'approved' and is_available(p)),
    'requests_today', (select count(*) from requests where (created_at at time zone 'Africa/Khartoum')::date = today),
    'requests_week', (select count(*) from requests where created_at > now() - interval '7 days'),
    'requests_total', (select count(*) from requests),
    'reviews_total', (select count(*) from reviews),
    'avg_rating', (select round(coalesce(avg(stars), 0)::numeric, 1) from reviews),
    'reports_open', (select count(*) from reports where status = 'open'),
    'issues_open', (select count(*) from issue_reports where status in ('new','review')),
    'by_day', (select jsonb_agg(jsonb_build_object('d', to_char(g, 'MM-DD'), 'n', coalesce(c.n, 0)) order by g)
               from generate_series(today - 6, today, interval '1 day') g
               left join (select (created_at at time zone 'Africa/Khartoum')::date dd, count(*) n from requests group by 1) c on c.dd = g::date),
    'top_services', (select coalesce(jsonb_agg(t order by (t->>'requests_week')::int desc, (t->>'providers')::int desc), '[]'::jsonb) from (
        select jsonb_build_object('id', s.id, 'name', s.name, 'icon', s.icon,
          'providers', (select count(*) from providers p where p.status = 'approved' and s.id = any(p.services)),
          'requests_week', (select count(*) from requests r where r.service = s.id and r.created_at > now() - interval '7 days')) t
        from services s order by 1 limit 8) z),
    'by_city', (select coalesce(jsonb_agg(jsonb_build_object('city_id', city_id, 'n', n) order by n desc), '[]'::jsonb)
                from (select city_id, count(*) n from providers where status = 'approved' group by 1 order by 2 desc limit 8) y)
  );
end $function$
