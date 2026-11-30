-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: rate_hit(p_key text, p_max integer, p_secs integer)
-- Returns: void | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres}  (NULL = default ACL)
-- md5(def): 647c804037969cda9bf6ceaa898a47cb | chars: 792

CREATE OR REPLACE FUNCTION public.rate_hit(p_key text, p_max integer, p_secs integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r rate_limits;
begin
  if random() < 0.01 then delete from rate_limits where win < now() - interval '1 day'; delete from notifications where created_at < now() - interval '120 days'; end if;
  insert into rate_limits(k, n, win) values (p_key, 1, now())
  on conflict (k) do update set
    n = case when rate_limits.win < now() - make_interval(secs => p_secs) then 1 else rate_limits.n + 1 end,
    win = case when rate_limits.win < now() - make_interval(secs => p_secs) then now() else rate_limits.win end
  returning * into r;
  if r.n > p_max then raise exception 'rate_limited'; end if;
end $function$
