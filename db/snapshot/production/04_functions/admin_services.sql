-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_services(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 31d76ca88290d62ea5b418cb81f44eda | chars: 565

CREATE OR REPLACE FUNCTION public.admin_services(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'icon', s.icon, 'active', s.active, 'sort', s.sort, 'cat', s.cat, 'featured', s.featured, 'feat_order', s.feat_order, 'tag', s.tag,
      'providers', (select count(*) from providers p where s.id = any(p.services))) order by s.sort, s.name), '[]'::jsonb) from services s);
end $function$
