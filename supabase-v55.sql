-- v55: عدّاد مشاهدات الملف الشخصي (مرة لكل زائر في اليوم)
create table if not exists public.profile_views(provider_id uuid not null references public.providers(id) on delete cascade, viewer text not null, day date not null, primary key(provider_id,viewer,day));
alter table public.profile_views enable row level security;
create index if not exists profile_views_day_idx on public.profile_views(provider_id,day);

CREATE OR REPLACE FUNCTION public.view_count(pid uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from profile_views
  where provider_id = pid and day > (now() at time zone 'Africa/Khartoum')::date - 30;
$function$;

CREATE OR REPLACE FUNCTION public.record_view(p_id uuid, p_viewer text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_viewer is null or length(p_viewer) < 8 or length(p_viewer) > 64 then return; end if;
  if not exists (select 1 from providers where id = p_id and status = 'approved') then return; end if;
  insert into profile_views (provider_id, viewer, day)
  values (p_id, p_viewer, (now() at time zone 'Africa/Khartoum')::date)
  on conflict do nothing;
end $function$;

CREATE OR REPLACE FUNCTION public.provider_public(p providers, p_dist double precision)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'id', p.id, 'name', p.name, 'services', to_jsonb(p.services), 'state_id', p.state_id, 'city_id', p.city_id,
    'hood', p.hood, 'experience', p.experience, 'price', p.price, 'price_max', p.price_max, 'bio', p.bio, 'from', p.work_from, 'to', p.work_to,
    'available', is_available(p),
    'off', case when is_available(p) then null when not p.available then 'busy' when not in_hours(p) then 'hours' else 'away' end,
    'seen_s', case when p.last_seen is null then null else greatest(0, extract(epoch from (now() - p.last_seen))::bigint) end,
    'photo', p.photo, 'verified', p.verified, 'jobs', job_count(p.id), 'tier', provider_tier(p), 'username', p.username, 'age', case when p.birth_date is null then null else date_part('year', age(p.birth_date))::int end,
    'distance_km', case when p_dist is null then null else round(p_dist::numeric, 1) end,
    'rating', case when s.n >= 3 then round(s.avg::numeric, 1) else null end,
    'rating_n', s.n, 'ok', s.ok, 'fail', s.fail, 'is_new', provider_is_new(p), 'state_closed', state_closed(p.state_id),
    'reply_pct', case when (rs->>'n')::int >= 3 then round(100.0 * (rs->>'fast')::int / (rs->>'n')::int)::int else null end,
    'reply_n', (rs->>'n')::int, 'demo', false,
    'views', view_count(p.id),
    'joined', to_char(p.created_at at time zone 'Africa/Khartoum', 'YYYY-MM-DD'))
  from (select count(stars)::int n, coalesce(avg(stars), 0) avg,
               count(*) filter (where success)::int ok, count(*) filter (where not success)::int fail
        from reviews where provider_id = p.id) s, reply_stat(p.id) rs;
$function$;

grant execute on function public.record_view(uuid,text) to anon, authenticated;
