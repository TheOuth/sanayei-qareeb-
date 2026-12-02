-- supabase-v28.rollback.sql : يعيد الحالة قبل v28 (تعريفات الدوال من لقطة الإنتاج 2026-11-30). لا يحذف بيانات أخرى.
-- تنبيه: حذف الجدول name_change_requests يحذف طلبات تغيير الأسماء المسجّلة بعد v28.

CREATE OR REPLACE FUNCTION public.trg_notif_provider()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status is distinct from old.status then
    if new.status = 'approved' then perform notif_add(new.id, 'account', 'تم قبول حسابك', 'أهلًا بك! ملفك ظاهر الآن للزبائن. فعّل "أنا متاح الآن" لتصلك الطلبات.');
    elsif new.status = 'rejected' then perform notif_add(new.id, 'account', 'لم يُقبل حسابك', 'تواصل مع الدعم لمعرفة السبب وتصحيح بياناتك.');
    elsif new.status = 'suspended' then perform notif_add(new.id, 'account', 'تم إيقاف حسابك مؤقتًا', 'تواصل مع الدعم لمعرفة التفاصيل.');
    end if;
  end if;
  if new.verified and not old.verified then
    perform notif_add(new.id, 'verify', 'تم توثيق هويتك', 'حصلت على علامة التوثيق. سيراها الزبائن بجانب اسمك.');
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.register_provider(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare pid uuid; tk text; ph text := norm_phone(p->>'phone'); wa text := coalesce(norm_phone(nullif(p->>'whatsapp', '')), norm_phone(p->>'phone')); bd date; cs text := left(trim(coalesce(p->>'custom_service', '')), 40);
  pmin int := coalesce((p->>'price')::int, 0); pmax int := coalesce((p->>'price_max')::int, 0);
begin
  if ph is null or wa is null then raise exception 'invalid_phone'; end if; perform check_full_name(p->>'name');
  if length(coalesce(p->>'password', '')) < 6 then raise exception 'weak'; end if;
  if jsonb_typeof(p->'services') is distinct from 'array' or (jsonb_array_length(p->'services') = 0 and length(cs) < 2) then raise exception 'invalid'; end if;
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

CREATE OR REPLACE FUNCTION public.apply_profile(p_id uuid, p jsonb, p_admin boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare wa text; ph text; bd date; em text; pmin int; pmax int;
begin
  if p ? 'services' and (jsonb_typeof(p->'services') is distinct from 'array' or jsonb_array_length(p->'services') = 0) then raise exception 'invalid'; end if;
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

CREATE OR REPLACE FUNCTION public.profile_pct(p providers)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select (case when p.photo <> '' then 30 else 0 end) + (case when length(trim(p.bio)) >= 20 then 25 else 0 end)
       + (case when length(trim(p.hood)) > 0 then 15 else 0 end) + (case when p.price > 0 and p.price_max >= p.price then 10 else 0 end)
       + (case when p.experience > 0 then 10 else 0 end) + (case when p.password_hash is not null then 10 else 0 end);
$function$;

CREATE OR REPLACE FUNCTION public.profile_missing(p providers)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select to_jsonb(array_remove(array[
    case when coalesce(p.photo, '') = '' then 'photo' end,
    case when length(trim(coalesce(p.bio, ''))) < 20 then 'bio' end,
    case when length(trim(coalesce(p.hood, ''))) = 0 then 'hood' end,
    case when coalesce(p.price, 0) <= 0 then 'price' end,
    case when coalesce(p.price, 0) > 0 and coalesce(p.price_max, 0) < p.price then 'price_max' end,
    case when coalesce(p.experience, 0) <= 0 then 'experience' end,
    case when p.password_hash is null then 'password' end
  ], null)) $function$;

alter table public.providers alter column available set default false;
drop function if exists public.admin_report_counts(text);
drop function if exists public.admin_add_report(text,uuid,text);
drop function if exists public.request_name_change(uuid,text,text,text);
drop function if exists public.my_name_change(uuid,text);
drop function if exists public.admin_name_changes(text);
drop function if exists public.admin_decide_name_change(text,uuid,boolean,text);
drop table if exists public.name_change_requests;
