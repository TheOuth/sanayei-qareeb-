-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: provider_self(p_id uuid, p_token text)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): 3f66fa68c709d98c9ca6086b66e0e802 | chars: 1567

CREATE OR REPLACE FUNCTION public.provider_self(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare pr providers; res jsonb; today date := (now() at time zone 'Africa/Khartoum')::date;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  update providers set last_seen = now(),
    open_days = case when last_open_day is distinct from today then open_days + 1 else open_days end,
    last_open_day = today where id = p_id;
  select * into pr from providers where id = p_id;
  res := provider_public(pr, null) || jsonb_build_object('phone', pr.phone, 'whatsapp', pr.whatsapp, 'status', pr.status, 'flag', pr.available, 'in_hours', in_hours(pr),
    'radius', pr.radius, 'has_password', pr.password_hash is not null, 'pct', profile_pct(pr), 'missing', profile_missing(pr), 'verified', pr.verified, 'birth_date', pr.birth_date, 'email', pr.email, 'email_verified', pr.email_verified, 'username_changed', pr.username_changed,
    'gray_status', pr.gray_status, 'badge_reason', pr.badge_reason,
    'commission_due', coalesce((select sum(amount) from commissions where provider_id = p_id and status = 'due'), 0),
    'requests_week', (select count(*) from requests where provider_id = p_id and created_at > now() - interval '7 days'),
    'pending_n', (select count(*) from requests where provider_id = p_id and accept_status = 'pending' and created_at > now() - interval '2 hours'));
  return res;
end $function$
