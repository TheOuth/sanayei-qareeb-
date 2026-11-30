-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: featured_providers(p_lat double precision, p_lng double precision, p_limit integer, p_offset integer)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): e207bc02f8b1de81ba8d3780db2d00db | chars: 1767

CREATE OR REPLACE FUNCTION public.featured_providers(p_lat double precision, p_lng double precision, p_limit integer, p_offset integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare lim int := greatest(1, least(coalesce(p_limit, 12), 24)); off int := greatest(0, coalesce(p_offset, 0)); items jsonb; n int;
begin
  with c as (
    select p, case when p_lat is null or p_lng is null then null else haversine_km(p_lat, p_lng, p.lat, p.lng) end d,
           (select coalesce(avg(stars),0) from reviews r where r.provider_id = p.id) av,
           (select count(stars) from reviews r where r.provider_id = p.id) rn,
           (select count(*) from reviews r where r.provider_id = p.id and success) ok,
           profile_pct(p) + (case when p.verified then 20 else 0 end) + least(job_count(p.id), 30) * 3
             + least((select count(*) from requests q where q.provider_id = p.id and q.created_at > now() - interval '30 days'), 10)::int * 5 score,
           is_available(p) av_now
    from providers p where p.status = 'approved' and not state_closed(p.state_id)
  ), o as (
    select *, coalesce(floor(d / 3), 0) band, case when rn >= 3 then av else 0 end sav from c
  ), pg as (
    select * from o order by av_now desc, band, score desc, sav desc, ok desc, d nulls last, (p).created_at limit lim + 1 offset off
  )
  select coalesce(jsonb_agg(provider_public(p, d) order by av_now desc, band, score desc, sav desc, ok desc, d nulls last), '[]'::jsonb), count(*) into items, n
  from (select * from pg limit lim) z;
  return jsonb_build_object('items', items,
    'more', exists (select 1 from providers where status = 'approved' and not state_closed(state_id) offset off + lim));
end $function$
