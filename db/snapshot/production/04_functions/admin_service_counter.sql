-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_service_counter(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 275fae97a57578081424d809b6d01d06 | chars: 1164

CREATE OR REPLACE FUNCTION public.admin_service_counter(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((
    select jsonb_agg(x order by (x->>'rejected')::int desc) from (
      select jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'username', p.username, 'status', p.status, 'city_id', p.city_id,
        'running',   count(*) filter (where q.accept_status = 'accepted' and q.status = 'new' and coalesce(q.prov_confirm,'') <> 'not_done'),
        'done',      count(*) filter (where q.accept_status = 'accepted' and q.status = 'done'),
        'rejected',  count(*) filter (where q.accept_status = 'accepted' and q.status <> 'done' and q.prov_confirm = 'not_done'),
        'declined',  count(*) filter (where q.accept_status = 'declined'),
        'last_at',   max(q.created_at) filter (where q.accept_status = 'accepted')) as x
      from providers p join requests q on q.provider_id = p.id
      group by p.id
      having count(*) filter (where q.accept_status = 'accepted') > 0
    ) t), '[]'::jsonb);
end $function$
