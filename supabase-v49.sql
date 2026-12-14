-- v49: التوثيق بالوثيقة مدموج مع الشارة الرمادية.
-- gray_status: none → pending (الملف 100%) → doc_requested (طلبت الإدارة وثيقة) → doc_sent (أرسلها) → approved | (رفض: يرجع doc_requested)
create table if not exists public.verify_docs (
  provider_id uuid primary key references public.providers(id) on delete cascade,
  doc_type text not null check (doc_type in ('passport','national_id','license','birth_cert')),
  img text not null,
  created_at timestamptz not null default now());
alter table public.verify_docs enable row level security;
revoke all on table public.verify_docs from public, anon, authenticated;

-- حذف الوثائق التي مرّ عليها 7 أيام دون مراجعة
create or replace function public._verify_purge() returns void language plpgsql security definer set search_path = public as $$
begin
  with d as (delete from verify_docs where created_at < now() - interval '7 days' returning provider_id)
  update providers set gray_status = 'doc_requested' where id in (select provider_id from d) and gray_status = 'doc_sent';
end $$;
revoke execute on function public._verify_purge() from public, anon, authenticated;

create or replace function public.admin_verify_request(p_code text, p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  update providers set gray_status = 'doc_requested' where id = p_id and gray_status in ('pending','rejected','doc_requested','none');
  if not found then return false; end if;
  perform notif_add(p_id, 'verify_doc', 'طلب توثيق حسابك', 'اضغط لإرسال صورة واضحة لوثيقة واحدة (جواز سفر، أو رقم وطني، أو رخصة قيادة، أو شهادة ميلاد). تُحذف الصورة فور اعتماد التوثيق ولا يراها أحد غير الإدارة.');
  insert into audit_log(action, provider_id, detail) values ('verify_requested', p_id, '');
  return true;
end $$;

create or replace function public.provider_submit_verify_doc(p_id uuid, p_token text, p_type text, p_img text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from providers where id = p_id and token = p_token) then raise exception 'forbidden'; end if;
  if p_type not in ('passport','national_id','license','birth_cert') then raise exception 'invalid'; end if;
  if p_img is null or p_img !~ '^data:image/(jpeg|png|webp);base64,' or length(p_img) > 900000 then raise exception 'invalid'; end if;
  if not exists (select 1 from providers where id = p_id and gray_status in ('doc_requested','doc_sent')) then raise exception 'not_requested'; end if;
  perform _verify_purge();
  insert into verify_docs(provider_id, doc_type, img) values (p_id, p_type, p_img)
    on conflict (provider_id) do update set doc_type = excluded.doc_type, img = excluded.img, created_at = now();
  update providers set gray_status = 'doc_sent' where id = p_id;
  return true;
end $$;

create or replace function public.admin_verify_docs(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  perform _verify_purge();
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'photo', p.photo, 'doc_type', d.doc_type, 'at', (extract(epoch from d.created_at) * 1000)::bigint) order by d.created_at) from verify_docs d join providers p on p.id = d.provider_id where p.gray_status = 'doc_sent'), '[]'::jsonb);
end $$;

create or replace function public.admin_verify_doc_img(p_code text, p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return (select jsonb_build_object('doc_type', doc_type, 'img', img) from verify_docs where provider_id = p_id);
end $$;

-- الحسم: القبول يمنح الرمادية + علامة التوثيق ويحذف الصورة فورًا؛ الرفض يحذفها ويطلب صورة أوضح
create or replace function public.admin_verify_decide(p_code text, p_id uuid, p_approve boolean, p_note text default null) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  if not exists (select 1 from providers where id = p_id and gray_status = 'doc_sent') then return false; end if;
  delete from verify_docs where provider_id = p_id;
  if p_approve then
    update providers set gray_status = 'approved', verified = true, verified_at = coalesce(verified_at, now()) where id = p_id;
    perform notif_add(p_id, 'badge:gray', 'تهانينا! تم توثيق حسابك', 'اعتمدت الإدارة توثيقك وحُذفت صورة الوثيقة. تظهر شارتك الرمادية الآن بجانب اسمك، وأكمل 5 معاملات ناجحة للحصول على الشارة الخضراء.');
    insert into audit_log(action, provider_id, detail) values ('gray_approved', p_id, left(coalesce(p_note,''), 200));
  else
    update providers set gray_status = 'doc_requested' where id = p_id;
    perform notif_add(p_id, 'verify_doc', 'لم نتمكن من قبول الوثيقة', coalesce(nullif(trim(p_note), ''), 'الصورة غير واضحة.') || ' اضغط لإعادة إرسال صورة أوضح. حُذفت الصورة السابقة.');
    insert into audit_log(action, provider_id, detail) values ('verify_rejected', p_id, left(coalesce(p_note,''), 200));
  end if;
  return true;
end $$;

-- الاعتماد المباشر (بلا وثيقة) يمنح علامة التوثيق أيضًا
create or replace function public.admin_badge_decide(p_code text, p_id uuid, p_approve boolean, p_note text default null) returns boolean language plpgsql security definer set search_path to 'public' as $function$
begin
  perform assert_admin(p_code);
  if p_approve then
    update providers set gray_status = 'approved', verified = true, verified_at = coalesce(verified_at, now()) where id = p_id;
    delete from verify_docs where provider_id = p_id;
    perform notif_add(p_id, 'badge:gray', 'تهانينا! حصلت على الشارة الرمادية', 'راجعت الإدارة ملفك واعتمدته. تظهر شارتك الآن بجانب اسمك، وأكمل 5 معاملات ناجحة للحصول على الشارة الخضراء.');
    insert into audit_log(action, provider_id, detail) values ('gray_approved', p_id, left(coalesce(p_note,''), 200));
  else
    update providers set gray_status = 'rejected' where id = p_id;
    delete from verify_docs where provider_id = p_id;
    perform notif_add(p_id, 'account', 'لم نمنحك الشارة الرمادية', coalesce(nullif(trim(p_note), ''), 'راجع بيانات ملفك وتأكد أنها صحيحة ثم تواصل مع الدعم.'));
    insert into audit_log(action, provider_id, detail) values ('gray_rejected', p_id, left(coalesce(p_note,''), 200));
  end if;
  return found;
end $function$;

revoke execute on function public.admin_verify_request(text,uuid), public.provider_submit_verify_doc(uuid,text,text,text), public.admin_verify_docs(text), public.admin_verify_doc_img(text,uuid), public.admin_verify_decide(text,uuid,boolean,text) from public;
grant execute on function public.admin_verify_request(text,uuid), public.provider_submit_verify_doc(uuid,text,text,text), public.admin_verify_docs(text), public.admin_verify_doc_img(text,uuid), public.admin_verify_decide(text,uuid,boolean,text) to anon, authenticated;

-- عدّاد الشارات يشمل الوثائق المرسلة
do $do$
declare def text;
begin
  def := pg_get_functiondef('public.admin_counts(text)'::regprocedure);
  def := replace(def, $a$gray_status = 'pending' and status = 'approved'$a$, $b$gray_status in ('pending','doc_sent') and status = 'approved'$b$);
  execute def;
end $do$;

-- فلاتر الشارات: pending (بانتظار القرار) | docs (وثائق مرسلة) | requested (طُلبت منه الوثيقة) | manual | blocked | all
create or replace function public.admin_badges(p_code text, p_filter text default 'pending', p_q text default null) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(x order by (x->>'created')::bigint desc) from (
    select jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'city_id', p.city_id, 'photo', p.photo, 'jobs', job_count(p.id), 'pct', profile_pct(p),
      'gray_status', p.gray_status, 'manual', p.badge_manual, 'reason', p.badge_reason, 'tier', provider_tier(p), 'verified', p.verified, 'blocked', p.badge_block,
      'created', (extract(epoch from p.created_at) * 1000)::bigint) x
    from providers p
    where p.status in ('approved','suspended')
      and (case p_filter when 'pending' then p.gray_status = 'pending' when 'docs' then p.gray_status = 'doc_sent' when 'requested' then p.gray_status = 'doc_requested'
                         when 'manual' then p.badge_manual <> '' when 'blocked' then p.badge_block when 'all' then true else false end)
      and (p_q is null or p_q = '' or p.name ilike '%' || p_q || '%' or p.phone like '%' || p_q || '%')
    limit 100) z), '[]'::jsonb);
end $function$;
