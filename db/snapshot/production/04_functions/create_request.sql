-- ARCHIVAL SNAPSHOT of a production definition. NOT A MIGRATION. DO NOT EXECUTE.
-- Source: pg_get_functiondef() on project pwqtvixjkpvyajqmfqpa, schema public, taken 2026-11-30 (read-only).
-- Signature: create_request(p jsonb)
-- Returns: jsonb | language: plpgsql | volatility: v | security_definer: True
-- proconfig: ['search_path=public'] | owner: postgres
-- proacl: {postgres=X/postgres,service_role=X/postgres,anon=X/postgres,authenticated=X/postgres}  (NULL = default ACL)
-- md5(def): c9ce7bc5f262be92baf5736865bbb857 | chars: 2069

CREATE OR REPLACE FUNCTION public.create_request(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid uuid; pr providers; an text := p->>'anon_id'; pid uuid := (p->>'provider_id')::uuid; sv text := p->>'service'; acct uuid;
begin
  if an is null or length(an) < 8 then raise exception 'invalid'; end if;
  if nullif(p->>'client_pid','') is not null and (p->>'client_pid')::uuid = pid then raise exception 'self_request'; end if;
  if nullif(p->>'account_id','') is not null then
    select id into acct from accounts where id = (p->>'account_id')::uuid and token = p->>'account_token';
    if acct is not null and exists (select 1 from providers where id = pid and account_id = acct) then raise exception 'self_request'; end if;
  end if;
  select * into pr from providers where id = pid and status = 'approved';
  if not found then raise exception 'not_found'; end if;
  if state_closed(pr.state_id) then raise exception 'state_closed'; end if;
  if sv is null or not (sv = any(pr.services)) then raise exception 'invalid'; end if;
  select id into rid from requests where anon_id = an and provider_id = pid and channel = 'app' and created_at > now() - interval '24 hours'
    and status = 'new' and (accept_status = 'accepted' or (accept_status = 'pending' and created_at > now() - interval '2 hours')) limit 1;
  if rid is not null then return jsonb_build_object('id', rid, 'existing', true); end if;
  if (select count(*) from requests where anon_id = an and accept_status = 'pending' and created_at > now() - interval '2 hours') >= 5 then raise exception 'too_many_pending'; end if;
  if (select count(*) from requests where anon_id = an and channel = 'app' and created_at > now() - interval '24 hours') >= 15 then raise exception 'daily_limit'; end if;
  insert into requests(provider_id, anon_id, service, city_id, channel, accept_status, client_account_id)
    values (pid, an, sv, p->>'city_id', 'app', 'pending', acct) returning id into rid;
  return jsonb_build_object('id', rid);
end $function$
