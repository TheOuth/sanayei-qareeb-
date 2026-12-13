-- v41: تاريخ الميلاد بطلب وموافقة الإدارة + رسائل قبول/رفض تفصيلية لكل نوع طلب
alter table public.contact_change_requests drop constraint if exists contact_change_requests_kind_check;
alter table public.contact_change_requests add constraint contact_change_requests_kind_check check (kind in ('whatsapp', 'email', 'birth'));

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
  elsif p_kind = 'birth' then
    nv := check_birth(p_value, true)::text; ov := pr.birth_date::text;
  else raise exception 'invalid'; end if;
  if nv is not distinct from ov then raise exception 'same_value'; end if;
  if length(rs) < 5 then raise exception 'invalid'; end if;
  if exists (select 1 from contact_change_requests where provider_id = p_id and kind = p_kind and status = 'pending') then raise exception 'already_pending'; end if;
  perform rate_hit('ccr:' || p_id::text, 6, 86400);
  insert into contact_change_requests(provider_id, kind, old_value, new_value, reason) values (p_id, p_kind, ov, nv, rs);
  return true;
end $$;

create or replace function admin_decide_contact_change(p_code text, p_id uuid, p_accept boolean, p_note text) returns boolean
language plpgsql security definer set search_path = public as $$
declare r contact_change_requests; nt text := left(coalesce(trim(p_note), ''), 300); lbl text; ok_body text; tail text;
begin
  perform assert_admin(p_code);
  select * into r from contact_change_requests where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.status <> 'pending' then raise exception 'already_decided'; end if;
  lbl := case r.kind when 'whatsapp' then 'رقم الواتساب' when 'birth' then 'تاريخ الميلاد' else 'البريد الإلكتروني' end;
  tail := case when nt <> '' then E'\n' || 'ملاحظة الإدارة: ' || nt else '' end;
  if p_accept then
    if r.kind = 'whatsapp' then
      update providers set whatsapp = r.new_value where id = r.provider_id;
      ok_body := 'تم قبول تغيير رقم الواتساب إلى ' || r.new_value || '. سيتواصل الزبائن معك على الرقم الجديد.';
    elsif r.kind = 'birth' then
      update providers set birth_date = r.new_value::date where id = r.provider_id;
      ok_body := 'تم قبول تغيير تاريخ ميلادك إلى ' || r.new_value || '.';
    else
      update providers set email = r.new_value, email_verified = false where id = r.provider_id;
      ok_body := 'تم قبول البريد الجديد (' || r.new_value || ') لكنه غير موثّق بعد. افتح تعديل الملف ثم البريد الإلكتروني واضغط «إرسال الرمز» لتأكيده.';
    end if;
    update contact_change_requests set status = 'accepted', admin_note = nt, decided_at = now() where id = p_id;
    perform notif_add(r.provider_id, 'name_ok', '✅ تم قبول تغيير ' || lbl, ok_body || tail);
  else
    update contact_change_requests set status = 'rejected', admin_note = nt, decided_at = now() where id = p_id;
    perform notif_add(r.provider_id, 'name_no', '❌ لم يُقبل تغيير ' || lbl,
      'لم تقبل الإدارة طلب تغيير ' || lbl || ' إلى ' || r.new_value || '. ' || case when nt <> '' then 'السبب: ' || nt else 'تواصل مع الدعم لمعرفة التفاصيل.' end);
  end if;
  return true;
end $$;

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
    perform notif_add(r.provider_id, 'name_ok', '✅ تم قبول تغيير الاسم', 'تم قبول تغيير اسمك إلى ' || r.new_name || '. يظهر الاسم الجديد في ملفك الآن.' || case when nt <> '' then E'\nملاحظة الإدارة: ' || nt else '' end);
  else
    update name_change_requests set status = 'rejected', admin_note = nt, decided_at = now() where id = p_id;
    perform notif_add(r.provider_id, 'name_no', '❌ لم يُقبل تغيير الاسم', 'لم تقبل الإدارة طلب تغيير اسمك إلى ' || r.new_name || '. ' || case when nt <> '' then 'السبب: ' || nt else 'تواصل مع الدعم لمعرفة التفاصيل.' end);
  end if;
  return true;
end $function$;

-- لا تعديل مباشر لتاريخ الميلاد إن كان مسجلاً (الحسابات القديمة بلا تاريخ تضيفه مرة واحدة)
create or replace function update_profile(p_id uuid, p_token text, p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare pr providers; q jsonb := p - 'whatsapp' - 'email';
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.birth_date is not null then q := q - 'birth_date'; end if;
  perform apply_profile(p_id, q, false);
  return true;
end $$;
