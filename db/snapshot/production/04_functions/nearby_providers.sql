-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: nearby_providers(p_lat double precision, p_lng double precision, p_service text, p_city text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 085b84d08a5d1ac37ed380f965dfc332 | chars: 2367

CREATE OR REPLACE FUNCTION public.nearby_providers(p_lat double precision, p_lng double precision, p_service text, p_city text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare inr jsonb; cty jsonb; oth jsonb;
begin
  -- يظهر كل الصنايعية المعتمدين (متاحون أو لا)، والمتاحون الآن أولًا؛ الطلب مسموح للجميع
  with c as (
    select p, haversine_km(p_lat, p_lng, p.lat, p.lng) d,
           (select coalesce(avg(stars),0) from reviews r where r.provider_id = p.id) av,
           (select count(stars) from reviews r where r.provider_id = p.id) n,
           (select count(*) from reviews r where r.provider_id = p.id and success) ok,
           profile_pct(p) + (case when p.verified then 20 else 0 end) + least(job_count(p.id), 30) * 3
             + least((select count(*) from requests q where q.provider_id = p.id and q.created_at > now() - interval '30 days'), 10)::int * 5 score,
           is_available(p) av_now
    from providers p
    where p.status = 'approved' and p_service = any(p.services) and not state_closed(p.state_id)
  ), o as (
    select *, floor(d / 3) band, case when n >= 3 then av else 0 end sav from c
  )
  select
    (select coalesce(jsonb_agg(provider_public(p, d) order by av_now desc, band, score desc, sav desc, ok desc, d), '[]') from (select * from o
       where (p).city_id = p_city and ((p).radius = 'all' or d <= (p).radius::double precision) order by av_now desc, band, score desc, sav desc, ok desc, d limit 20) a),
    (select coalesce(jsonb_agg(provider_public(p, d) order by av_now desc, band, score desc, sav desc, ok desc, d), '[]') from (select * from o where (p).city_id = p_city order by av_now desc, band, score desc, sav desc, ok desc, d limit 20) b),
    (select coalesce(jsonb_agg(x), '[]') from (select provider_public(p, d) x from o where (p).city_id <> p_city order by av_now desc, band, score desc, sav desc, ok desc, d limit 10) z)
  into inr, cty, oth;
  if jsonb_array_length(inr) > 0 then return jsonb_build_object('tier','inrange','items',inr); end if;
  if jsonb_array_length(cty) > 0 then return jsonb_build_object('tier','nearest_city','items',cty); end if;
  if jsonb_array_length(oth) > 0 then return jsonb_build_object('tier','other_city','items',oth); end if;
  return jsonb_build_object('tier','none','items','[]'::jsonb);
end $function$
