-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_accounts(p_code text, p_q text, p_limit integer, p_offset integer)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 14783e9a018c641b8d83bf98e2f3f0f8 | chars: 1406

CREATE OR REPLACE FUNCTION public.admin_accounts(p_code text, p_q text DEFAULT ''::text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare q text := lower(trim(coalesce(p_q,''))); lim int := greatest(1, least(coalesce(p_limit,30), 100));
begin
  perform assert_admin(p_code);
  return jsonb_build_object(
    'total', (select count(*) from accounts a where q = '' or lower(a.name) like '%'||q||'%' or a.phone like '%'||q||'%' or lower(coalesce(a.email,'')) like '%'||q||'%'),
    'items', coalesce((select jsonb_agg(x) from (
      select jsonb_build_object('id', a.id, 'name', a.name, 'phone', a.phone, 'email', a.email, 'email_verified', a.email_verified,
        'created_at', a.created_at, 'last_seen', a.last_seen,
        'provider_id', pr.id, 'provider_status', pr.status, 'username', pr.username,
        'requests', (select count(*) from requests r where r.client_account_id = a.id)) x
      from accounts a left join lateral (select id, status, username from providers where account_id = a.id order by created_at limit 1) pr on true
      where q = '' or lower(a.name) like '%'||q||'%' or a.phone like '%'||q||'%' or lower(coalesce(a.email,'')) like '%'||q||'%'
      order by a.created_at desc limit lim offset greatest(0, coalesce(p_offset,0))) s), '[]'::jsonb));
end $function$
