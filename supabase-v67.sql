-- v67: تبويب الشارات في لوحة التحكم: عرض بيانات صاحب الحساب مع الوثيقة، وتبويب «وثائق للمراجعة» يشمل القديم المعلّق، ونص طلب الوثيقة.
create or replace function admin_verify_doc_img(p_code text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return (select jsonb_build_object('doc_type', d.doc_type, 'img', d.img, 'uploaded', (extract(epoch from d.created_at) * 1000)::bigint,
      'name', p.name, 'phone', p.phone, 'city_id', p.city_id, 'photo', p.photo, 'birth_date', p.birth_date::text)
    from verify_docs d join providers p on p.id = d.provider_id where d.provider_id = p_id);
end $$;

create or replace function admin_badges(p_code text, p_filter text default 'docs', p_q text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(x order by (x->>'created')::bigint desc) from (
    select jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone, 'city_id', p.city_id, 'photo', p.photo, 'jobs', job_count(p.id), 'pct', profile_pct(p),
      'gray_status', p.gray_status, 'manual', p.badge_manual, 'reason', p.badge_reason, 'tier', provider_tier(p), 'verified', p.verified, 'blocked', p.badge_block,
      'created', (extract(epoch from p.created_at) * 1000)::bigint) x
    from providers p
    where p.status in ('approved','suspended')
      and (case p_filter when 'pending' then p.gray_status = 'pending' when 'docs' then p.gray_status in ('doc_sent','pending') when 'requested' then p.gray_status = 'doc_requested'
                         when 'manual' then p.badge_manual <> '' when 'blocked' then p.badge_block when 'all' then true else false end)
      and (p_q is null or p_q = '' or p.name ilike '%' || p_q || '%' or p.phone like '%' || p_q || '%')
    limit 100) z), '[]'::jsonb);
end $$;

create or replace function admin_verify_request(p_code text, p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  update providers set gray_status = 'doc_requested' where id = p_id and gray_status in ('pending','rejected','doc_requested','none');
  if not found then return false; end if;
  perform notif_add(p_id, 'verify_doc', 'طلب توثيق حسابك', 'اضغط لإرسال صورة واضحة لوثيقة واحدة (جواز سفر، أو رقم وطني، أو رخصة قيادة، أو شهادة ميلاد). تُحذف الصورة فور مراجعتها، والهدف حماية مستخدمي التطبيق من المحتالين، ولا يراها أحد غير الإدارة.');
  insert into audit_log(action, provider_id, detail) values ('verify_requested', p_id, '');
  return true;
end $$;
