-- v56: الحي وأقرب معلم في الطلب (الحي يراه المقدم مع الطلب، والمعلم بعد القبول فقط)
alter table public.requests add column if not exists client_hood text, add column if not exists client_landmark text;

CREATE OR REPLACE FUNCTION public.create_request(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid uuid; pr providers; an text := p->>'anon_id'; pid uuid := (p->>'provider_id')::uuid; sv text := p->>'service'; acct uuid;
  hd text := nullif(left(btrim(coalesce(p->>'hood','')), 40), ''); lm text := nullif(left(btrim(coalesce(p->>'landmark','')), 60), '');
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
  insert into requests(provider_id, anon_id, service, city_id, channel, accept_status, client_account_id, client_hood, client_landmark)
    values (pid, an, sv, p->>'city_id', 'app', 'pending', acct, hd, lm) returning id into rid;
  return jsonb_build_object('id', rid);
end $function$;

CREATE OR REPLACE FUNCTION public.provider_requests(p_id uuid, p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'service', r.service, 'channel', r.channel, 'accept', req_state(r),
      'client', r.status, 'confirm', r.prov_confirm, 'amount', r.prov_amount, 'commission', commission_for(r.service),
      'hood', r.client_hood, 'landmark', case when r.accept_status = 'accepted' then r.client_landmark end,
      'ts', (extract(epoch from r.created_at) * 1000)::bigint) order by (req_state(r) = 'pending') desc, r.created_at desc), '[]'::jsonb)
    from (select * from requests where provider_id = p_id and created_at > now() - interval '60 days' and accept_status <> 'cancelled' order by created_at desc limit 40) r);
end $function$;

