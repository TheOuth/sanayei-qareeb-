-- v58: نظام الاعتراضات (المزوّد يعترض على «لم تُحتسب» والإدارة تقرر)
create table if not exists disputes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references requests(id) on delete cascade,
  provider_id uuid not null references providers(id) on delete cascade,
  reason text not null,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table disputes enable row level security;
create index if not exists disputes_prov_idx on disputes(provider_id, created_at desc);

CREATE OR REPLACE FUNCTION public.admin_counts(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return jsonb_build_object('badges', (select count(*) from providers where gray_status in ('pending','doc_sent') and status = 'approved'),
                            'custom', (select count(*) from custom_services where status = 'pending'),
                            'commissions', (select count(*) from commissions where status = 'due'),
                            'unpaid', _unpaid_jobs(),
                            'disputes', (select count(*) from disputes where status = 'pending'));
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_dispute_decide(p_code text, p_id uuid, p_accept boolean, p_note text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare d disputes%rowtype; nt text := nullif(btrim(coalesce(p_note,'')),'');
begin
  perform assert_admin(p_code);
  select * into d from disputes where id = p_id and status = 'pending' for update;
  if not found then raise exception 'not_found'; end if;
  update disputes set status = case when p_accept then 'accepted' else 'rejected' end, admin_note = nt, decided_at = now() where id = p_id;
  if p_accept then
    update requests set status = 'done' where id = d.request_id;
    perform notif_add(d.provider_id, 'dispute', 'تم قبول اعتراضك', 'راجعنا اعتراضك واحتسبنا الخدمة لك.' || coalesce(E'\nملاحظة الإدارة: ' || nt, ''));
  else
    perform notif_add(d.provider_id, 'dispute', 'نتيجة اعتراضك', 'راجعنا اعتراضك ولم نتمكن من احتساب الخدمة.' || coalesce(E'\nملاحظة الإدارة: ' || nt, ''));
  end if;
  return true;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_disputes(p_code text, p_status text DEFAULT 'pending'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', d.id, 'request_id', d.request_id, 'status', d.status, 'reason', d.reason, 'admin_note', d.admin_note,
      'created', d.created_at, 'decided', d.decided_at,
      'provider_id', p.id, 'provider', p.name, 'whatsapp', p.whatsapp, 'phone', p.phone,
      'service', r.service, 'client_status', r.status, 'prov_confirm', r.prov_confirm, 'amount', r.prov_amount,
      'accept_status', r.accept_status, 'req_created', r.created_at, 'prov_at', r.prov_at)
      order by d.created_at desc)
    from disputes d join requests r on r.id = d.request_id join providers p on p.id = d.provider_id
    where (p_status = 'all' or d.status = p_status)), '[]'::jsonb);
end $function$
;

CREATE OR REPLACE FUNCTION public.provider_open_dispute(p_id uuid, p_token text, p_request uuid, p_reason text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r requests%rowtype; rs text := btrim(coalesce(p_reason,''));
begin
  if not exists (select 1 from providers where id = p_id and token = p_token and status <> 'banned') then raise exception 'forbidden'; end if;
  select * into r from requests where id = p_request and provider_id = p_id;
  if not found then raise exception 'not_found'; end if;
  if length(rs) < 10 then return 'short'; end if;
  if length(rs) > 600 then rs := left(rs, 600); end if;
  if r.prov_confirm is distinct from 'done' or r.status = 'done' then return 'not_eligible'; end if;
  if r.status = 'new' and coalesce(r.prov_at, r.created_at) > now() - interval '3 days' then return 'too_early'; end if;
  if coalesce(r.prov_at, r.created_at) < now() - interval '14 days' then return 'expired'; end if;
  if exists (select 1 from disputes where request_id = p_request) then return 'exists'; end if;
  if (select count(*) from disputes where provider_id = p_id and created_at > now() - interval '30 days') >= 5 then return 'limit'; end if;
  insert into disputes(request_id, provider_id, reason) values (p_request, p_id, rs);
  perform notif_add(p_id, 'dispute', 'تم استلام اعتراضك', 'استلمنا اعتراضك على الخدمة وسنراجعه ونبلغك بالنتيجة قريبًا.');
  return 'ok';
end $function$
;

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
      'dispute', (select d.status from disputes d where d.request_id = r.id),
      'dispute_note', (select d.admin_note from disputes d where d.request_id = r.id),
      'can_dispute', (r.prov_confirm = 'done' and r.status <> 'done'
          and not exists (select 1 from disputes d where d.request_id = r.id)
          and coalesce(r.prov_at, r.created_at) > now() - interval '14 days'
          and not (r.status = 'new' and coalesce(r.prov_at, r.created_at) > now() - interval '3 days')),
      'ts', (extract(epoch from r.created_at) * 1000)::bigint) order by (req_state(r) = 'pending') desc, r.created_at desc), '[]'::jsonb)
    from (select * from requests where provider_id = p_id and created_at > now() - interval '60 days' and accept_status <> 'cancelled' order by created_at desc limit 40) r);
end $function$;

grant execute on function provider_open_dispute(uuid,text,uuid,text), admin_disputes(text,text), admin_dispute_decide(text,uuid,boolean,text) to anon, authenticated;
