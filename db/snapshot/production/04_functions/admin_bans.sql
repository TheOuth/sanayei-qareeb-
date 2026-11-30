-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_bans(p_code text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): ba9f42737c5dc6542585ad6820a1d9f1 | chars: 1960

CREATE OR REPLACE FUNCTION public.admin_bans(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return jsonb_build_object(
    'banned', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'provider_id', b.provider_id, 'name', b.name, 'phone', b.phone, 'email', b.email, 'birth_date', b.birth_date,
        'reason', b.reason, 'ts', (extract(epoch from b.created_at) * 1000)::bigint, 'exists', exists (select 1 from providers p where p.id = b.provider_id),
        'due', coalesce((select sum(c.amount) from commissions c where c.provider_id = b.provider_id and c.status = 'due'), 0)) order by b.created_at desc)
      from bans b where b.lifted_at is null), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'email', p.email, 'birth_date', p.birth_date, 'status', p.status,
        'ts', (extract(epoch from p.created_at) * 1000)::bigint, 'ban_name', b.name, 'ban_phone', b.phone, 'ban_reason', b.reason, 'ban_birth', b.birth_date) order by p.created_at desc)
      from providers p join bans b on b.id = p.ban_match where p.status <> 'banned'), '[]'::jsonb),
    'appeals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'provider_id', a.provider_id, 'name', p.name, 'phone', p.phone, 'kind', a.kind, 'body', a.body, 'status', a.status,
        'note', a.admin_note, 'ts', (extract(epoch from a.created_at) * 1000)::bigint, 'reason', (select b.reason from bans b where b.provider_id = a.provider_id and b.lifted_at is null limit 1),
        'due', coalesce((select sum(c.amount) from commissions c where c.provider_id = a.provider_id and c.status = 'due'), 0)) order by (a.status = 'pending') desc, a.created_at desc)
      from (select * from ban_appeals order by created_at desc limit 100) a join providers p on p.id = a.provider_id), '[]'::jsonb));
end $function$
