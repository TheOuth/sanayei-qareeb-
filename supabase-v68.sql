-- v68: البلاغات بلا إيقاف تلقائي (الإيقاف يدوي فقط) + بلاغ واحد لكل جهاز على كل مقدم خدمة + حد 5 بلاغات/ساعة لكل عنوان.
--      إحصاءات النشاط (أرقام فقط، للمدير): activity_daily + ping_active + admin_activity + تنظيف يومي.
create or replace function report_provider(p_id uuid, p_anon text, p_reason text, p_acc uuid default null, p_acc_token text default null, p_pid uuid default null, p_ptoken text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare r jsonb := _reporter(p_acc, p_acc_token, p_pid, p_ptoken);
begin
  if length(trim(coalesce(p_reason,''))) < 3 then raise exception 'invalid'; end if;
  perform rate_hit('rep:' || client_ip(), 5, 3600);
  if exists (select 1 from reports where provider_id = p_id and anon_id = p_anon and created_at > now() - interval '30 days') then return true; end if;
  insert into reports(provider_id, anon_id, reason, reporter_name) values (p_id, p_anon, left(trim(p_reason), 300), coalesce(r->>'name',''));
  return true;
end $$;

create or replace function admin_reports(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'provider_id', r.provider_id, 'provider_name', p.name, 'provider_status', p.status,
    'reason', r.reason, 'reporter', r.reporter_name, 'rk', md5(r.anon_id), 'ts', (extract(epoch from r.created_at) * 1000)::bigint) order by r.created_at desc), '[]')
    from reports r join providers p on p.id = r.provider_id where r.status = 'open');
end $$;

create or replace function admin_resolve_reports(p_code text, p_ids uuid[]) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  perform assert_admin(p_code);
  update reports set status = 'resolved' where id = any(p_ids) and status = 'open';
  get diagnostics n = row_count; return n;
end $$;

create table if not exists activity_daily (
  day date not null, kind text not null check (kind in ('client','provider')), k text not null,
  city text not null default '', src text not null default 'app',
  primary key (day, kind, k));
alter table activity_daily enable row level security;

create or replace function ping_active(p_anon text, p_city text default '', p_src text default 'app', p_pid uuid default null, p_ptoken text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Africa/Khartoum')::date; c text := left(regexp_replace(coalesce(p_city,''), '[^a-zA-Z0-9_-]', '', 'g'), 40); s text := case when p_src = 'web' then 'web' else 'app' end; pc text;
begin
  if p_anon is null or length(p_anon) < 10 or length(p_anon) > 40 then return false; end if;
  perform rate_hit('ping:' || p_anon, 10, 3600);
  perform rate_hit('pingip:' || client_ip(), 600, 3600);
  if p_pid is not null and p_ptoken is not null then
    select city_id into pc from providers where id = p_pid and token = p_ptoken;
    if found then
      insert into activity_daily(day, kind, k, city, src) values (d, 'provider', p_pid::text, coalesce(pc,''), s) on conflict do nothing;
      return true;
    end if;
  end if;
  insert into activity_daily(day, kind, k, city, src) values (d, 'client', p_anon, c, s)
  on conflict (day, kind, k) do update set city = case when activity_daily.city = '' then excluded.city else activity_daily.city end;
  return true;
end $$;
revoke all on function ping_active(text, text, text, uuid, text) from public;
grant execute on function ping_active(text, text, text, uuid, text) to anon, authenticated;

create or replace function admin_activity(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Africa/Khartoum')::date; res jsonb;
begin
  perform assert_admin(p_code);
  with pa as (  -- نشاط مقدمي الخدمة: سجل النشاط + آخر ظهور
    select a.day, a.k, a.city from activity_daily a where a.kind = 'provider' and a.day > d - 30
    union
    select (p.last_seen at time zone 'Africa/Khartoum')::date, p.id::text, coalesce(p.city_id,'') from providers p
      where p.status = 'approved' and p.last_seen is not null and (p.last_seen at time zone 'Africa/Khartoum')::date > d - 30),
  ca as (select day, k, city, src from activity_daily where kind = 'client' and day > d - 30),
  cities as (
    select city from ca union select city from pa union select coalesce(city_id,'') from providers where status = 'approved')
  select jsonb_build_object(
    'clients', jsonb_build_object('d1', (select count(distinct k) from ca where day = d), 'd7', (select count(distinct k) from ca where day > d - 7), 'd30', (select count(distinct k) from ca)),
    'providers', jsonb_build_object('d1', (select count(distinct k) from pa where day = d), 'd7', (select count(distinct k) from pa where day > d - 7), 'd30', (select count(distinct k) from pa),
       'total', (select count(*) from providers where status = 'approved')),
    'src', jsonb_build_object('app', (select count(distinct k) from ca where day > d - 7 and src = 'app'), 'web', (select count(distinct k) from ca where day > d - 7 and src = 'web')),
    'series', (select coalesce(jsonb_agg(jsonb_build_object('day', x.g::text, 'clients', (select count(*) from ca where ca.day = x.g), 'providers', (select count(distinct k) from pa where pa.day = x.g)) order by x.g), '[]')
               from (select (d - n)::date g from generate_series(0, 13) n) x),
    'cities', (select coalesce(jsonb_agg(jsonb_build_object('city', c.city,
        'c1', (select count(distinct k) from ca where ca.city = c.city and day = d), 'c7', (select count(distinct k) from ca where ca.city = c.city and day > d - 7), 'c30', (select count(distinct k) from ca where ca.city = c.city),
        'p1', (select count(distinct k) from pa where pa.city = c.city and day = d), 'p7', (select count(distinct k) from pa where pa.city = c.city and day > d - 7), 'p30', (select count(distinct k) from pa where pa.city = c.city),
        'pt', (select count(*) from providers where status = 'approved' and coalesce(city_id,'') = c.city))), '[]') from cities c))
  into res;
  return res;
end $$;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('activity_purge', '37 3 * * *', $c$delete from activity_daily where day < current_date - 120$c$);
  end if;
end $$;
