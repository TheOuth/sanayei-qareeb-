-- v52: اسم المقيّم الاختياري، عمولة الطلب لمقدم الخدمة، فرز مقدمي الخدمة
alter table public.reviews add column if not exists client_name text;
alter table public.reviews_hidden add column if not exists client_name text;

drop function if exists public.add_review(uuid, text, text, integer, text);
create or replace function public.add_review(p_request uuid, p_anon text, p_outcome text, p_stars integer, p_comment text, p_name text default null)
 returns boolean language plpgsql security definer set search_path to 'public' as $function$
declare rq requests; nm text := nullif(left(regexp_replace(trim(coalesce(p_name,'')), '[<>]', '', 'g'), 30), '');
begin
  select * into rq from requests where id = p_request and anon_id = p_anon;
  if not found then raise exception 'forbidden'; end if;
  if rq.accept_status <> 'accepted' then raise exception 'not_accepted'; end if;
  if rq.status <> 'new' then raise exception 'already'; end if;
  if p_outcome = 'not_agreed' then update requests set status = 'not_agreed' where id = p_request; return true; end if;
  if p_outcome not in ('done','failed') then raise exception 'forbidden'; end if;
  update requests set status = p_outcome where id = p_request;
  insert into reviews(request_id, provider_id, stars, comment, success, client_name)
    values (p_request, rq.provider_id, case when p_stars is null then null else greatest(1, least(5, p_stars)) end, left(coalesce(p_comment, ''), 300), p_outcome = 'done', nm);
  return true;
end $function$;
grant execute on function public.add_review(uuid, text, text, integer, text, text) to anon, authenticated;

create or replace function public.provider_public_reviews(p_id uuid) returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('stars', stars, 'comment', comment, 'success', success, 'name', client_name,
    'ts', (extract(epoch from created_at)*1000)::bigint) order by created_at desc), '[]'::jsonb)
  from (select * from reviews where provider_id = p_id
        and exists (select 1 from providers where id = p_id and status = 'approved')
        order by created_at desc limit 100) r;
$function$;

do $do$
declare d text;
begin
  d := pg_get_functiondef('public.get_provider(uuid,double precision,double precision)'::regprocedure);
  d := replace(d, $a$jsonb_build_object('stars', stars, 'comment', comment, 'success', success, 'ts'$a$, $b$jsonb_build_object('stars', stars, 'comment', comment, 'success', success, 'name', client_name, 'ts'$b$);
  execute d;
end $do$;

create or replace function public.provider_requests(p_id uuid, p_token text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'service', r.service, 'channel', r.channel, 'accept', req_state(r),
      'client', r.status, 'confirm', r.prov_confirm, 'amount', r.prov_amount, 'commission', commission_for(r.service),
      'ts', (extract(epoch from r.created_at) * 1000)::bigint) order by (req_state(r) = 'pending') desc, r.created_at desc), '[]'::jsonb)
    from (select * from requests where provider_id = p_id and created_at > now() - interval '60 days' and accept_status <> 'cancelled' order by created_at desc limit 40) r);
end $function$;

drop function if exists public.featured_providers(double precision, double precision, integer, integer);
create or replace function public.featured_providers(p_lat double precision, p_lng double precision, p_limit integer, p_offset integer, p_sort text default null)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare lim int := greatest(1, least(coalesce(p_limit, 12), 24)); off int := greatest(0, coalesce(p_offset, 0)); items jsonb; n int;
begin
  with c as (
    select p, case when p_lat is null or p_lng is null then null else haversine_km(p_lat, p_lng, p.lat, p.lng) end d,
           (select coalesce(avg(stars),0) from reviews r where r.provider_id = p.id) av,
           (select count(stars) from reviews r where r.provider_id = p.id) rn,
           (select count(*) from reviews r where r.provider_id = p.id and success) ok,
           profile_pct(p) + (case when p.verified then 20 else 0 end) + least(job_count(p.id), 30) * 3
             + least((select count(*) from requests q where q.provider_id = p.id and q.created_at > now() - interval '30 days'), 10)::int * 5 score,
           is_available(p) av_now, job_count(p.id) jc,
           (select case when (rs->>'n')::int >= 3 then 100.0 * (rs->>'fast')::int / (rs->>'n')::int else -1 end from (select reply_stat(p.id) rs) z) rp
    from providers p where p.status = 'approved' and not state_closed(p.state_id)
  ), o as (
    select *, coalesce(floor(d / 3), 0) band, case when rn >= 3 then av else 0 end sav,
      case coalesce(p_sort,'') when 'near' then coalesce(d, 1e9)
        when 'rating' then -(case when rn >= 3 then av else -1 end)
        when 'reply' then -rp
        when 'oldest' then extract(epoch from (p).created_at)
        when 'jobs' then -jc::double precision
        else 0 end sk
    from c
  ), pg as (
    select * from o order by av_now desc, sk, band, score desc, sav desc, ok desc, d nulls last, (p).created_at limit lim + 1 offset off
  )
  select coalesce(jsonb_agg(provider_public(p, d) order by av_now desc, sk, band, score desc, sav desc, ok desc, d nulls last), '[]'::jsonb), count(*) into items, n
  from (select * from pg limit lim) z;
  return jsonb_build_object('items', items,
    'more', exists (select 1 from providers where status = 'approved' and not state_closed(state_id) offset off + lim));
end $function$;
grant execute on function public.featured_providers(double precision, double precision, integer, integer, text) to anon, authenticated;
