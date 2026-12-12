-- طلبات تغيير رقم الواتساب والبريد الإلكتروني (بموافقة الإدارة) + منع تعديلهما مباشرة من التطبيق
create table if not exists public.contact_change_requests (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  kind text not null check (kind in ('whatsapp', 'email')),
  old_value text,
  new_value text not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists contact_change_one_pending on public.contact_change_requests(provider_id, kind) where status = 'pending';
alter table public.contact_change_requests enable row level security;
revoke all on table public.contact_change_requests from public, anon, authenticated;

create or replace function request_contact_change(p_id uuid, p_token text, p_kind text, p_value text, p_reason text) returns boolean
language plpgsql security definer set search_path = public as $$
declare pr providers; nv text; rs text := left(trim(coalesce(p_reason, '')), 500); ov text;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if p_kind = 'whatsapp' then
    nv := norm_phone(p_value); if nv is null then raise exception 'invalid_phone'; end if; ov := pr.whatsapp;
  elsif p_kind = 'email' then
    nv := check_email(p_value); if nv is null or nv = '' then raise exception 'invalid'; end if; ov := pr.email;
  else raise exception 'invalid'; end if;
  if nv is not distinct from ov then raise exception 'same_value'; end if;
  if length(rs) < 5 then raise exception 'invalid'; end if;
  if exists (select 1 from contact_change_requests where provider_id = p_id and kind = p_kind and status = 'pending') then raise exception 'already_pending'; end if;
  perform rate_hit('ccr:' || p_id::text, 6, 86400);
  insert into contact_change_requests(provider_id, kind, old_value, new_value, reason) values (p_id, p_kind, ov, nv, rs);
  return true;
end $$;

create or replace function my_contact_changes(p_id uuid, p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('kind', k.kind, 'new_value', k.new_value, 'status', k.status, 'admin_note', k.admin_note))
    from (select distinct on (kind) * from contact_change_requests where provider_id = p_id order by kind, created_at desc) k), '[]'::jsonb);
end $$;

create or replace function admin_contact_changes(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(x order by (x->>'status') <> 'pending', (x->>'ts')::bigint desc), '[]'::jsonb) from (
    select jsonb_build_object('id', c.id, 'provider_id', c.provider_id, 'name', p.name, 'phone', p.phone, 'kind', c.kind, 'old_value', c.old_value, 'new_value', c.new_value,
      'reason', c.reason, 'status', c.status, 'admin_note', c.admin_note, 'ts', (extract(epoch from c.created_at) * 1000)::bigint) x
    from contact_change_requests c join providers p on p.id = c.provider_id
    where c.status = 'pending' or c.decided_at > now() - interval '60 days') t);
end $$;

create or replace function admin_decide_contact_change(p_code text, p_id uuid, p_accept boolean, p_note text) returns boolean
language plpgsql security definer set search_path = public as $$
declare r contact_change_requests; nt text := left(coalesce(trim(p_note), ''), 300); lbl text;
begin
  perform assert_admin(p_code);
  select * into r from contact_change_requests where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.status <> 'pending' then raise exception 'already_decided'; end if;
  lbl := case r.kind when 'whatsapp' then 'رقم الواتساب' else 'البريد الإلكتروني' end;
  if p_accept then
    if r.kind = 'whatsapp' then update providers set whatsapp = r.new_value where id = r.provider_id;
    else update providers set email = r.new_value, email_verified = false where id = r.provider_id; end if;
    update contact_change_requests set status = 'accepted', admin_note = nt, decided_at = now() where id = p_id;
    perform notif_add(r.provider_id, 'name_ok', '✅ تم قبول طلب تغيير ' || lbl, 'القيمة الجديدة: ' || r.new_value || case when nt <> '' then E'\n' || nt else '' end);
  else
    update contact_change_requests set status = 'rejected', admin_note = nt, decided_at = now() where id = p_id;
    perform notif_add(r.provider_id, 'name_no', '❌ لم يُقبل طلب تغيير ' || lbl, case when nt <> '' then nt else 'تواصل مع الدعم لمعرفة التفاصيل.' end);
  end if;
  return true;
end $$;

-- لا تعديل مباشر للواتساب/البريد من التطبيق (بطلب وموافقة الإدارة)
create or replace function update_profile(p_id uuid, p_token text, p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  perform apply_profile(p_id, p - 'whatsapp' - 'email', false);
  return true;
end $$;

revoke execute on function request_contact_change(uuid,text,text,text,text), my_contact_changes(uuid,text), admin_contact_changes(text), admin_decide_contact_change(text,uuid,boolean,text) from public;
grant execute on function request_contact_change(uuid,text,text,text,text), my_contact_changes(uuid,text), admin_contact_changes(text), admin_decide_contact_change(text,uuid,boolean,text) to anon, authenticated;
