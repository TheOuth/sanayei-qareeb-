-- v74: فترة مجانية للعمولة بزر من لوحة التحكم + منع تكرار نفس العميل في عدّاد الشارات
-- (1) المفاتيح: commission_free_from / commission_free_until (ميلي ثانية) و jobs_rule_from (بداية قاعدة العدّ الجديدة؛ ما قبلها يُحتسب كما كان)
insert into app_settings(key, value) values ('jobs_rule_from', (extract(epoch from now()) * 1000)::bigint::text) on conflict (key) do nothing;

create or replace function commission_active() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(nullif((select value from app_settings where key = 'commission_free_until'), ''), '0')::bigint <= (extract(epoch from now()) * 1000)::bigint;
$$;

create or replace function commission_for(p_service text) returns numeric language sql stable security definer set search_path = public as $$
  select case when not commission_active() then 0 else coalesce(
    (select amount from commission_rules where kind = 'service' and key = p_service),
    (select cr.amount from commission_rules cr join services s on s.cat = cr.key where cr.kind = 'cat' and s.id = p_service),
    coalesce(nullif((select value from app_settings where key = 'commission_fixed'), ''), '0')::numeric) end;
$$;

-- p_months = 0 ينهي الفترة المجانية الآن ويفعّل العمولة؛ غير ذلك يبدأ فترة مجانية من الآن
create or replace function admin_set_free_period(p_code text, p_months int) returns jsonb language plpgsql security definer set search_path = public as $$
declare nowms bigint := (extract(epoch from now()) * 1000)::bigint; untilms bigint := 0;
begin
  perform assert_admin(p_code);
  if p_months is null or p_months < 0 or p_months > 36 then raise exception 'invalid'; end if;
  if p_months > 0 then
    untilms := (extract(epoch from now() + make_interval(months => p_months)) * 1000)::bigint;
    insert into app_settings(key, value) values ('commission_free_from', nowms::text) on conflict (key) do update set value = excluded.value;
  end if;
  insert into app_settings(key, value) values ('commission_free_until', untilms::text) on conflict (key) do update set value = excluded.value;
  return jsonb_build_object('free_until', untilms);
end $$;
revoke all on function admin_set_free_period(text, int) from public;
grant execute on function admin_set_free_period(text, int) to anon, authenticated;

create or replace function _unpaid_jobs() returns bigint language sql stable security definer set search_path = public as $$
  with fx as (select coalesce(nullif((select value from app_settings where key = 'commission_fixed'), ''), '0')::numeric f),
  w as (select coalesce(nullif((select value from app_settings where key = 'commission_free_from'), ''), '0')::bigint a, coalesce(nullif((select value from app_settings where key = 'commission_free_until'), ''), '0')::bigint b),
  j as (select p.id, (select count(*) from requests r where r.provider_id = p.id and r.status = 'done' and r.prov_confirm = 'done'
                      and not (extract(epoch from r.created_at) * 1000 >= (select a from w) and extract(epoch from r.created_at) * 1000 < (select b from w))) jobs,
               coalesce((select sum(c.amount) from commission_payments c where c.provider_id = p.id), 0) paid from providers p)
  select coalesce(sum(greatest(0, j.jobs - floor(j.paid / (select f from fx)))), 0)::bigint from j where (select f from fx) > 0 and commission_active()
$$;

-- (2) عدّاد الأعمال للشارات: نفس العميل مع نفس المزوّد يُحتسب مرة كل 30 يومًا، وبحد أقصى 3 يوميًا. ما قبل jobs_rule_from يبقى كما هو.
create or replace function job_count(p_id uuid) returns integer language sql stable security definer set search_path = public as $$
  with cut as (select coalesce(nullif((select value from app_settings where key = 'jobs_rule_from'), ''), '0')::bigint ms),
  d as (
    select r.id, r.created_at, coalesce(r.prov_at, r.created_at) t, coalesce(r.client_account_id::text, r.anon_id) k,
           lag(coalesce(r.prov_at, r.created_at)) over (partition by coalesce(r.client_account_id::text, r.anon_id) order by coalesce(r.prov_at, r.created_at), r.id) pt
    from requests r where r.provider_id = p_id and r.status = 'done' and r.prov_confirm = 'done'
  ), c as (
    select *, extract(epoch from created_at) * 1000 < (select ms from cut) legacy from d
  ), e as (
    select *, row_number() over (partition by legacy, (t at time zone 'UTC')::date order by t, id) rn
    from c where legacy or k is null or pt is null or t - pt >= interval '30 days'
  )
  select count(*)::int from e where legacy or rn <= 3;
$$;

-- (3) app_config يعرض commission_free_until (0 = العمولة مفعّلة)
CREATE OR REPLACE FUNCTION public.app_config()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'support_whatsapp', coalesce((select value from app_settings where key = 'support_whatsapp'), ''),
    'support_email', coalesce((select value from app_settings where key = 'support_email'), ''),
    'commission_pct', coalesce((select value from app_settings where key = 'commission_pct'), '0')::numeric,
    'commission_fixed', coalesce((select value from app_settings where key = 'commission_fixed'), '0')::numeric,
    'commission_free_until', case when commission_active() then 0 else coalesce(nullif((select value from app_settings where key = 'commission_free_until'), ''), '0')::bigint end,
    'min_build', coalesce(nullif((select value from app_settings where key = 'min_build'), ''), '0')::int,
    'latest_build', coalesce(nullif((select value from app_settings where key = 'latest_build'), ''), '0')::int,
    'update_url', coalesce((select value from app_settings where key = 'update_url'), ''),
    'update_msg', coalesce((select value from app_settings where key = 'update_msg'), ''),
    'closed_states', coalesce((select value from app_settings where key = 'closed_states'), ''),
    'price_floor', coalesce(nullif((select value from app_settings where key = 'price_floor'), ''), '10000')::bigint,
    'price_cap', coalesce(nullif((select value from app_settings where key = 'price_cap'), ''), '1000000')::bigint,
    'show_done_count', coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1',
    'done_count', case when coalesce((select value from app_settings where key = 'show_done_count'), '0') = '1'
      then (select count(*)::int from requests where status = 'done' and prov_confirm = 'done') else 0 end,
    'show_play', coalesce((select value from app_settings where key = 'show_play'), '0') = '1' and coalesce((select value from app_settings where key = 'play_url'), '') <> '',
    'play_url', case when coalesce((select value from app_settings where key = 'show_play'), '0') = '1' then coalesce((select value from app_settings where key = 'play_url'), '') else '' end,
    'show_ios', coalesce((select value from app_settings where key = 'show_ios'), '0') = '1' and coalesce((select value from app_settings where key = 'ios_url'), '') <> '',
    'ios_url', case when coalesce((select value from app_settings where key = 'show_ios'), '0') = '1' then coalesce((select value from app_settings where key = 'ios_url'), '') else '' end,
    'apk_on', coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' and coalesce((select value from app_settings where key = 'apk_url'), '') <> '',
    'apk_url', case when coalesce((select value from app_settings where key = 'apk_on'), '0') = '1' then coalesce((select value from app_settings where key = 'apk_url'), '') else '' end,
    'soc_fb', coalesce(nullif((select value from app_settings where key = 'soc_fb'), ''), 'SanayeiSD'),
    'soc_ig', coalesce(nullif((select value from app_settings where key = 'soc_ig'), ''), 'SanayeiSD'),
    'soc_tt', coalesce(nullif((select value from app_settings where key = 'soc_tt'), ''), 'SanayeiSD'),
    'soc_x', coalesce(nullif((select value from app_settings where key = 'soc_x'), ''), 'SanayeiSD'),
    'hide_empty', coalesce((select value from app_settings where key = 'hide_empty'), '0') = '1');
$function$;
