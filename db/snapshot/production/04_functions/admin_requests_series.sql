-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: admin_requests_series(p_code text, p_range text)
-- Returns: jsonb | language: plpgsql | volatility: s | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 093252dfa34499d8e942e6acc3424d10 | chars: 2197

CREATE OR REPLACE FUNCTION public.admin_requests_series(p_code text, p_range text DEFAULT '7d'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare today date := (now() at time zone 'Africa/Khartoum')::date; unit text; n int; s date; pts jsonb; tot int; prev int; first_d date;
begin
  perform assert_admin(p_code);
  if p_range in ('7d','28d') then
    unit := 'day'; n := case p_range when '7d' then 7 else 28 end; s := today - (n-1);
  elsif p_range in ('6m','1y') then
    unit := 'month'; n := case p_range when '6m' then 6 else 12 end; s := (date_trunc('month', today) - make_interval(months => n-1))::date;
  else
    unit := 'month'; select coalesce(min((created_at at time zone 'Africa/Khartoum')::date), today) into first_d from requests;
    s := date_trunc('month', first_d)::date;
    n := greatest(1, least(36, (extract(year from age(date_trunc('month', today), s))*12 + extract(month from age(date_trunc('month', today), s)))::int + 1));
    s := (date_trunc('month', today) - make_interval(months => n-1))::date;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('d', case when unit='day' then to_char(g,'MM-DD') else to_char(g,'YYYY-MM') end, 'n', coalesce(c.n,0)) order by g), '[]'::jsonb) into pts
  from generate_series(s::timestamp, s::timestamp + make_interval(days => case when unit='day' then n-1 else 0 end, months => case when unit='month' then n-1 else 0 end), case when unit='day' then interval '1 day' else interval '1 month' end) g
  left join (select date_trunc(unit, created_at at time zone 'Africa/Khartoum')::date dd, count(*) n from requests group by 1) c on c.dd = g::date;
  select count(*) into tot from requests where (created_at at time zone 'Africa/Khartoum')::date >= s;
  if p_range = 'all' then prev := null;
  else select count(*) into prev from requests where (created_at at time zone 'Africa/Khartoum')::date >= (case when unit='day' then s - n else (s - make_interval(months => n))::date end) and (created_at at time zone 'Africa/Khartoum')::date < s; end if;
  return jsonb_build_object('range', p_range, 'unit', unit, 'points', pts, 'total', tot, 'prev', prev);
end $function$
