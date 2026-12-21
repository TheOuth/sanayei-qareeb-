-- v70: صياغة موحّدة لإشعارات الشارات (العنوان «مبروك! حصلت على الشارة X» والنص يذكر السبب والخطوة التالية).
create or replace function _badge_next(t text) returns text
language sql immutable set search_path = public as $$
  select case t
    when 'gray' then ' للحصول على الشارة التالية أكمل 5 معاملات ناجحة.'
    when 'green' then ' للحصول على الشارة الزرقاء أكمل 25 معاملة ناجحة.'
    when 'blue' then ' للحصول على الشارة الذهبية أكمل 100 معاملة ناجحة.'
    else '' end $$;

create or replace function admin_verify_decide(p_code text, p_id uuid, p_approve boolean, p_note text default null) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  if not exists (select 1 from providers where id = p_id and gray_status = 'doc_sent') then return false; end if;
  delete from verify_docs where provider_id = p_id;
  if p_approve then
    update providers set gray_status = 'approved', verified = true, verified_at = coalesce(verified_at, now()) where id = p_id;
    perform notif_add(p_id, 'badge:gray', 'مبروك! حصلت على الشارة الرمادية', 'تم قبول طلبك ومنحك الشارة الرمادية بعد اكتمال بياناتك والتحقق من هويتك، وحُذفت صورة وثيقتك.' || _badge_next('gray'));
    insert into audit_log(action, provider_id, detail) values ('gray_approved', p_id, left(coalesce(p_note,''), 200));
  else
    update providers set gray_status = 'doc_requested' where id = p_id;
    perform notif_add(p_id, 'verify_doc', 'لم نتمكن من قبول الوثيقة', coalesce(nullif(trim(p_note), ''), 'الصورة غير واضحة.') || ' اضغط لإعادة إرسال صورة أوضح. حُذفت الصورة السابقة.');
    insert into audit_log(action, provider_id, detail) values ('verify_rejected', p_id, left(coalesce(p_note,''), 200));
  end if;
  return true;
end $$;

create or replace function admin_badge_decide(p_code text, p_id uuid, p_approve boolean, p_note text default null) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  if p_approve then
    update providers set gray_status = 'approved', verified = true, verified_at = coalesce(verified_at, now()) where id = p_id;
    delete from verify_docs where provider_id = p_id;
    perform notif_add(p_id, 'badge:gray', 'مبروك! حصلت على الشارة الرمادية', 'تم قبول طلبك ومنحك الشارة الرمادية بعد اكتمال بياناتك والتحقق من هويتك.' || _badge_next('gray'));
    insert into audit_log(action, provider_id, detail) values ('gray_approved', p_id, left(coalesce(p_note,''), 200));
  else
    update providers set gray_status = 'rejected' where id = p_id;
    delete from verify_docs where provider_id = p_id;
    perform notif_add(p_id, 'account', 'لم نمنحك الشارة الرمادية', coalesce(nullif(trim(p_note), ''), 'راجع بيانات ملفك وتأكد أنها صحيحة ثم تواصل مع الدعم.'));
    insert into audit_log(action, provider_id, detail) values ('gray_rejected', p_id, left(coalesce(p_note,''), 200));
  end if;
  return found;
end $$;

create or replace function admin_set_badge(p_code text, p_id uuid, p_tier text, p_reason text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare pr providers; old_t text; new_t text; why text;
begin
  perform assert_admin(p_code);
  if coalesce(p_tier, '') not in ('', 'gray', 'green', 'blue', 'gold') then raise exception 'invalid'; end if;
  select * into pr from providers where id = p_id;
  if not found then raise exception 'not_found'; end if;
  old_t := provider_tier(pr);
  update providers set badge_manual = coalesce(p_tier, ''), badge_reason = case when coalesce(p_tier, '') = '' then '' else left(coalesce(p_reason, ''), 200) end,
    gray_status = case when p_tier = 'gray' then 'approved' else gray_status end where id = p_id;
  select * into pr from providers where id = p_id;
  new_t := provider_tier(pr);
  insert into audit_log(action, provider_id, detail) values ('badge_manual', p_id, coalesce(nullif(p_tier,''), 'إزالة') || ' - ' || left(coalesce(p_reason,''), 150));
  why := regexp_replace(trim(coalesce(p_reason, '')), '[.!؟?،,\s]+$', '');
  if tier_rank(new_t) > tier_rank(old_t) then
    perform notif_add(p_id, 'badge:' || new_t, 'مبروك! حصلت على الشارة ' || tier_name_ar(new_t),
      'منحتك الإدارة الشارة ' || tier_name_ar(new_t) || '. ' || case when why = '' then 'تقديرًا لمساهمتك في تحسين التطبيق. شكرًا لك!' else why || '.' end || _badge_next(new_t));
  elsif tier_rank(new_t) < tier_rank(old_t) then
    perform notif_add(p_id, 'badge_down:' || coalesce(nullif(new_t, ''), 'none'), 'تم تخفيض شارتك',
      case when new_t = '' then 'أُزيلت شارتك. ' else 'أصبحت شارتك الآن ' || tier_name_ar(new_t) || '. ' end || coalesce(nullif(trim(p_reason), ''), 'للاستفسار تواصل مع الدعم.'));
  end if;
  return true;
end $$;

create or replace function trg_notif_done() returns trigger
language plpgsql security definer set search_path = public as $$
declare sn text; jc int; tname text; tid text;
begin
  if new.status = 'done' and old.status is distinct from 'done' then
    select name into sn from services where id = new.service;
    perform notif_add(new.provider_id, 'confirm', 'العميل أكّد إتمام الخدمة', 'أكّد العميل أنك أنجزت' || coalesce(' خدمة ' || sn, ' الخدمة') || '. ادخل لوحتك وأكّد العمل وأدخل المبلغ ليُحتسب في شارتك.' || coalesce((select E'\n' || trim(_stars_line(r.stars::int, r.comment)) from reviews r where r.request_id = new.id and r.stars is not null order by r.created_at desc limit 1), ''));
  end if;
  if new.prov_confirm = 'done' and old.prov_confirm is distinct from 'done' then
    jc := job_count(new.provider_id);
    if jc in (5, 25, 100) then
      tid := case jc when 5 then 'green' when 25 then 'blue' else 'gold' end;
      tname := tier_name_ar(tid);
      if not exists (select 1 from notifications where provider_id = new.provider_id and kind like 'badge%' and title like '%الشارة ' || tname || '%') then
        perform notif_add(new.provider_id, 'badge:' || tid, 'مبروك! حصلت على الشارة ' || tname,
          'أكملت ' || jc || case when jc = 5 then ' معاملات' else ' معاملة' end || ' ناجحة وحصلت على الشارة ' || tname || '.' ||
          case tid when 'gold' then ' وهي أعلى شارات ساهلة. شكرًا لثقتك واستمر في التميّز.' else _badge_next(tid) end);
      end if;
    end if;
  end if;
  return new;
end $$;
