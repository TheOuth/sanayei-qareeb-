-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_list(p_code text, p_status text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): b0a59fcf0cbc3cbc6bbf50e3ea9cb7fb | chars: 639

CREATE OR REPLACE FUNCTION public.admin_list(p_code text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'phone', phone, 'whatsapp', whatsapp, 'services', to_jsonb(services),
    'state_id', state_id, 'city_id', city_id, 'hood', hood, 'experience', experience, 'price', price, 'bio', bio, 'status', status,
    'created', (extract(epoch from created_at) * 1000)::bigint) order by created_at desc), '[]') from providers where status = p_status);
end $function$
