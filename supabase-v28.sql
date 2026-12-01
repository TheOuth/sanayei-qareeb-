-- supabase-v28.sql : UI batch B (2026-12-01)
--  (2) متاح الآن مفعّل تلقائيًا عند التسجيل + رسالة قبول ترحيبية فقط
--  (5) حد أقصى 3 خدمات لمقدم الخدمة (يُفرض في register_provider و apply_profile لغير الإدارة)
--  (1) اشتراط توثيق البريد لاكتمال الملف 100% (وبالتالي للتأهل للشارة الرمادية)
--  (3) عدّاد البلاغات لكل مقدم خدمة + إضافة بلاغ يدويًا من الإدارة
--  (6) طلبات تغيير الاسم: جدول + دوال المقدم + دوال الإدارة
-- لا يلمس أي بيانات موجودة. لا روابط خارجية. لا دوال push.

-- ============ (2) ============
alter table public.providers alter column available set default true;

create or replace function public.trg_notif_provider()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if new.status is distinct from old.status then
    if new.status = 'approved' then perform notif_add(new.id, 'account', 'تم قبول حسابك', 'أهلًا بك في صنايعي قريب. نتمنى لك التوفيق، وملفك الآن ظاهر للزبائن.');
    elsif new.status = 'rejected' then perform notif_add(new.id, 'account', 'لم يُقبل حسابك', 'تواصل مع الدعم لمعرفة السبب وتصحيح بياناتك.');
    elsif new.status = 'suspended' then perform notif_add(new.id, 'account', 'تم إيقاف حسابك مؤقتًا', 'تواصل مع الدعم لمعرفة التفاصيل.');
    end if;
  end if;
  if new.verified and not old.verified then
    perform notif_add(new.id, 'verify', 'تم توثيق هويتك', 'حصلت على علامة التوثيق. سيراها الزبائن بجانب اسمك.');
  end if;
  return new;
end $function$;

-- ============ (5) ============
create or replace function public.register_provider(p jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions'
as $function$
declare pid uuid; tk text; ph text := norm_phone(p->>'phone'); wa text := coalesce(norm_phone(nullif(p->>'whatsapp', '')), norm_phone(p->>'phone')); bd date; cs text := left(trim(coalesce(p->>'custom_service', '')), 40);
  pmin int := coalesce((p->>'price')::int, 0); pmax int := coalesce((p->>'price_max')::int, 0);
begin
  if ph is null or wa is null then raise exception 'invalid_phone'; end if; perform check_full_name(p->>'name');
  if length(coalesce(p->>'password', '')) < 6 then raise exception 'weak'; end if;
  if jsonb_typeof(p->'services') is distinct from 'array' or (jsonb_array_length(p->'services') = 0 and length(cs) < 2) then raise exception 'invalid'; end if;
  if jsonb_array_length(p->'services') > 3 then raise exception 'too_many_services'; end if;
  if pmax = 0 then pmax := pmin; end if;
  if pmax < pmin then raise exception 'invalid_price'; end if;
  perform check_photo(p->>'photo');
  bd := check_birth(p->>'birth_date', true);
  insert into providers(name, phone, whatsapp, state_id, city_id, hood, lat, lng, radius, services, experience, price, price_max, bio, work_from, work_to, password_hash, photo, birth_date)
  values (left(p->>'name', 80), ph, wa, p->>'state_id', p->>'city_id', left(coalesce(p->>'hood',''), 60),
          (p->>'lat')::double precision, (p->>'lng')::double precision, p->>'radius',
          array(select jsonb_array_elements_text(p->'services')), (p->>'experience')::int, pmin, pmax,
          left(coalesce(p->>'bio',''), 200), p->>'from', p->>'to', crypt(p->>'password', gen_salt('bf')), coalesce(p->>'photo', ''), bd)
  returning id, token into pid, tk;
  if length(cs) >= 2 then insert into custom_services(provider_id, name, note) values (pid, cs, left(coalesce(p->>'custom_note', ''), 200)); end if;
  return jsonb_build_object('id', pid, 'token', tk);
end $function$;

create or replace function public.apply_profile(p_id uuid, p jsonb, p_admin boolean)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare wa text; ph text; bd date; em text; pmin int; pmax int;
begin
  if p ? 'services' and (jsonb_typeof(p->'services') is distinct from 'array' or jsonb_array_length(p->'services') = 0) then raise exception 'invalid'; end if;
  if not p_admin and p ? 'services' and jsonb_array_length(p->'services') > 3 then raise exception 'too_many_services'; end if;
  if nullif(p->>'whatsapp', '') is not null then wa := norm_phone(p->>'whatsapp'); if wa is null then raise exception 'invalid_phone'; end if; end if;
  if p_admin and nullif(p->>'phone', '') is not null then ph := norm_phone(p->>'phone'); if ph is null then raise exception 'invalid_phone'; end if; end if;
  if p ? 'email' then em := check_email(p->>'email'); end if;
  if p ? 'photo' then perform check_photo(p->>'photo'); end if;
  if nullif(p->>'birth_date', '') is not null then bd := check_birth(p->>'birth_date', true); end if;
  pmin := (p->>'price')::int; pmax := (p->>'price_max')::int;
  if pmin is not null and pmax is not null and pmax > 0 and pmax < pmin then raise exception 'invalid_price'; end if;
  update providers set
    name = case when p_admin and nullif(trim(p->>'name'), '') is not null and trim(p->>'name') <> name then check_full_name(p->>'name') else name end,
    whatsapp = coalesce(wa, whatsapp),
    phone = coalesce(ph, phone),
    state_id = coalesce(nullif(p->>'state_id', ''), state_id),
    city_id = coalesce(nullif(p->>'city_id', ''), city_id),
    hood = case when p ? 'hood' then left(coalesce(p->>'hood', ''), 60) else hood end,
    lat = coalesce((p->>'lat')::double precision, lat),
    lng = coalesce((p->>'lng')::double precision, lng),
    radius = coalesce(nullif(p->>'radius', ''), radius),
    services = case when p ? 'services' then array(select jsonb_array_elements_text(p->'services')) else services end,
    experience = coalesce((p->>'experience')::int, experience),
    price = coalesce(pmin, price),
    price_max = coalesce(nullif(pmax, 0), greatest(price_max, coalesce(pmin, price))),
    bio = case when p ? 'bio' then left(coalesce(p->>'bio', ''), 200) else bio end,
    photo = case when p ? 'photo' then coalesce(p->>'photo', '') else photo end,
    birth_date = coalesce(bd, birth_date),
    email = case when p ? 'email' then em else email end,
    work_from = coalesce(nullif(p->>'from', ''), work_from),
    work_to = coalesce(nullif(p->>'to', ''), work_to),
    admin_note = case when p_admin and p ? 'admin_note' then left(coalesce(p->>'admin_note', ''), 500) else admin_note end
  where id = p_id;
end $function$;

-- ============ (1) اكتمال الملف يتطلب بريدًا موثّقًا ============
create or replace function public.profile_pct(p providers)
 returns integer language sql immutable set search_path to 'public'
as $function$
  select least(
    (case when p.photo <> '' then 30 else 0 end) + (case when length(trim(p.bio)) >= 20 then 25 else 0 end)
    + (case when length(trim(p.hood)) > 0 then 15 else 0 end) + (case when p.price > 0 and p.price_max >= p.price then 10 else 0 end)
    + (case when p.experience > 0 then 10 else 0 end) + (case when p.password_hash is not null then 10 else 0 end),
    case when p.email_verified and length(trim(coalesce(p.email, ''))) > 0 then 100 else 90 end);
$function$;

create or replace function public.profile_missing(p providers)
 returns jsonb language sql immutable set search_path to 'public'
as $function$
  select to_jsonb(array_remove(array[
    case when coalesce(p.photo, '') = '' then 'photo' end,
    case when length(trim(coalesce(p.bio, ''))) < 20 then 'bio' end,
    case when length(trim(coalesce(p.hood, ''))) = 0 then 'hood' end,
    case when coalesce(p.price, 0) <= 0 then 'price' end,
    case when coalesce(p.price, 0) > 0 and coalesce(p.price_max, 0) < p.price then 'price_max' end,
    case when coalesce(p.experience, 0) <= 0 then 'experience' end,
    case when p.password_hash is null then 'password' end,
    case when not (coalesce(p.email_verified, false) and length(trim(coalesce(p.email, ''))) > 0) then 'email' end
  ], null)) $function$;

-- ============ (3) عدّاد البلاغات ============
create or replace function public.admin_report_counts(p_code text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(x order by (x->>'total')::int desc, (x->>'last_ts')::bigint desc), '[]'::jsonb) from (
    select jsonb_build_object('provider_id', p.id, 'name', p.name, 'phone', p.phone, 'status', p.status,
      'total', count(*), 'open', count(*) filter (where r.status = 'open'), 'resolved', count(*) filter (where r.status = 'resolved'),
      'manual', count(*) filter (where r.anon_id = 'admin:manual'),
      'last_ts', (extract(epoch from max(r.created_at)) * 1000)::bigint) x
    from reports r join providers p on p.id = r.provider_id
    group by p.id, p.name, p.phone, p.status) t);
end $function$;

create or replace function public.admin_add_report(p_code text, p_provider uuid, p_note text)
 returns boolean language plpgsql security definer set search_path to 'public'
as $function$
begin
  perform assert_admin(p_code);
  if not exists (select 1 from providers where id = p_provider) then raise exception 'not_found'; end if;
  insert into reports(provider_id, anon_id, reason, reporter_name)
  values (p_provider, 'admin:manual', left(coalesce(nullif(trim(p_note), ''), 'أُضيف يدويًا من الإدارة (بلاغ من صفحة البلاغات)'), 300), 'الإدارة (يدوي)');
  return true;
end $function$;

-- ============ (6) طلبات تغيير الاسم ============
create table if not exists public.name_change_requests (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  old_name text not null,
  new_name text not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists name_change_one_pending on public.name_change_requests(provider_id) where status = 'pending';
alter table public.name_change_requests enable row level security;
revoke all on table public.name_change_requests from public, anon, authenticated;

create or replace function public.request_name_change(p_id uuid, p_token text, p_new_name text, p_reason text)
 returns boolean language plpgsql security definer set search_path to 'public'
as $function$
declare pr providers; nn text; rs text := left(trim(coalesce(p_reason, '')), 500);
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  nn := check_full_name(p_new_name);
  if nn = pr.name then raise exception 'same_name'; end if;
  if length(rs) < 5 then raise exception 'invalid'; end if;
  if exists (select 1 from name_change_requests where provider_id = p_id and status = 'pending') then raise exception 'already_pending'; end if;
  perform rate_hit('ncr:' || p_id::text, 5, 86400);
  insert into name_change_requests(provider_id, old_name, new_name, reason) values (p_id, pr.name, nn, rs);
  return true;
end $function$;

create or replace function public.my_name_change(p_id uuid, p_token text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  return (select jsonb_build_object('id', n.id, 'new_name', n.new_name, 'reason', n.reason, 'status', n.status, 'admin_note', n.admin_note,
            'ts', (extract(epoch from n.created_at) * 1000)::bigint)
          from name_change_requests n where n.provider_id = p_id order by n.created_at desc limit 1);
end $function$;

create or replace function public.admin_name_changes(p_code text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(x order by (x->>'status') <> 'pending', (x->>'ts')::bigint desc), '[]'::jsonb) from (
    select jsonb_build_object('id', n.id, 'provider_id', n.provider_id, 'phone', p.phone, 'old_name', n.old_name, 'new_name', n.new_name, 'reason', n.reason,
      'status', n.status, 'admin_note', n.admin_note, 'ts', (extract(epoch from n.created_at) * 1000)::bigint) x
    from name_change_requests n join providers p on p.id = n.provider_id
    where n.status = 'pending' or n.decided_at > now() - interval '60 days') t);
end $function$;

create or replace function public.admin_decide_name_change(p_code text, p_id uuid, p_accept boolean, p_note text)
 returns boolean language plpgsql security definer set search_path to 'public'
as $function$
declare r name_change_requests; nt text := left(coalesce(trim(p_note), ''), 300);
begin
  perform assert_admin(p_code);
  select * into r from name_change_requests where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.status <> 'pending' then raise exception 'already_decided'; end if;
  if p_accept then
    update providers set name = check_full_name(r.new_name) where id = r.provider_id;
    update name_change_requests set status = 'accepted', admin_note = nt, decided_at = now() where id = p_id;
    perform notif_add(r.provider_id, 'name_ok', '✅ تم قبول طلب تغيير اسمك', 'اسمك الجديد: ' || r.new_name || case when nt <> '' then E'\n' || nt else '' end);
  else
    update name_change_requests set status = 'rejected', admin_note = nt, decided_at = now() where id = p_id;
    perform notif_add(r.provider_id, 'name_no', '❌ لم يُقبل طلب تغيير اسمك', case when nt <> '' then nt else 'تواصل مع الدعم لمعرفة التفاصيل.' end);
  end if;
  return true;
end $function$;

-- صلاحيات التنفيذ كما في الدوال الحالية (postgres، service_role، anon، authenticated)
do $$ declare f text; begin
  foreach f in array array[
    'admin_report_counts(text)', 'admin_add_report(text,uuid,text)', 'request_name_change(uuid,text,text,text)', 'my_name_change(uuid,text)',
    'admin_name_changes(text)', 'admin_decide_name_change(text,uuid,boolean,text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated, service_role', f);
  end loop;
end $$;
