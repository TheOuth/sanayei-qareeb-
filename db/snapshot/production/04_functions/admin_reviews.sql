-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_reviews(p_code text, p_filter text, p_q text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 160459c3f8f4fdcf6f9ea01110b9ce87 | chars: 1299

CREATE OR REPLACE FUNCTION public.admin_reviews(p_code text, p_filter text DEFAULT 'all'::text, p_q text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(x order by (x->>'ts')::bigint desc) from (
    select jsonb_build_object('id', r.id, 'provider_id', r.provider_id, 'provider', p.name, 'stars', r.stars, 'comment', r.comment, 'success', r.success,
      'ts', (extract(epoch from r.created_at)*1000)::bigint, 'hidden', r.hid, 'reason', r.reason) x
    from (select id, provider_id, stars, comment, success, created_at, false hid, null::text reason from reviews
          union all select id, provider_id, stars, comment, success, created_at, true, reason from reviews_hidden) r
    join providers p on p.id = r.provider_id
    where (coalesce(p_q,'') = '' or p.name ilike '%'||p_q||'%' or r.comment ilike '%'||p_q||'%')
      and case coalesce(p_filter,'all')
            when 'hidden' then r.hid
            when 'low' then not r.hid and (r.stars <= 2 or r.success = false)
            when 'comments' then not r.hid and coalesce(r.comment,'') <> ''
            else true end
    order by r.created_at desc limit 200) t), '[]'::jsonb);
end $function$
