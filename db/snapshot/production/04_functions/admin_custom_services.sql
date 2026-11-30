-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_custom_services(p_code text, p_status text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): e71ab35f38e9e2283e7adff50852200c | chars: 791

CREATE OR REPLACE FUNCTION public.admin_custom_services(p_code text, p_status text DEFAULT 'pending'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'note', c.note, 'status', c.status, 'admin_note', c.admin_note, 'suggest', c.suggest,
      'provider_id', c.provider_id, 'provider', p.name, 'phone', p.phone, 'city_id', p.city_id, 'created', (extract(epoch from c.created_at) * 1000)::bigint) order by c.created_at desc)
    from (select * from custom_services where (p_status = 'all' or status = p_status) order by created_at desc limit 100) c join providers p on p.id = c.provider_id), '[]'::jsonb);
end $function$
