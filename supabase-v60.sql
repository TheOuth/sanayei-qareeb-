-- v60: إيصالات العمولة داخل التطبيق + طلب الشارة الرمادية تلقائيًا + عدّادات تنبيه الإدارة
create table if not exists commission_receipts(
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references providers(id) on delete cascade,
  amount numeric not null,
  ref_no text not null,
  img text,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz);
alter table commission_receipts enable row level security;
create unique index if not exists commission_receipts_ref_uq on commission_receipts(lower(ref_no)) where status in ('pending','accepted');
create unique index if not exists commission_receipts_one_pending on commission_receipts(provider_id) where status='pending';

create or replace function provider_submit_receipt(p_id uuid, p_token text, p_amount numeric, p_ref text, p_img text) returns boolean
language plpgsql security definer set search_path=public as $$
begin
  if not exists (select 1 from providers where id=p_id and token=p_token) then raise exception 'forbidden'; end if;
  if p_ref is null or length(trim(p_ref)) < 4 or length(p_ref) > 60 then raise exception 'bad_ref'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'invalid'; end if;
  if p_img is null or p_img !~ '^data:image/(jpeg|png|webp);base64,' or length(p_img) > 900000 then raise exception 'invalid'; end if;
  if exists (select 1 from commission_receipts where provider_id=p_id and status='pending') then raise exception 'already_pending'; end if;
  if exists (select 1 from commission_receipts where lower(ref_no)=lower(trim(p_ref)) and status in ('pending','accepted')) then raise exception 'dup_ref'; end if;
  insert into commission_receipts(provider_id, amount, ref_no, img) values (p_id, p_amount, trim(p_ref), p_img);
  return true;
end $$;

create or replace function admin_receipts(p_code text, p_status text default 'pending') returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'provider_id',r.provider_id,'name',p.name,'phone',p.phone,'amount',r.amount,'ref_no',r.ref_no,'status',r.status,'note',r.note,
     'has_img',(r.img is not null),'ts',(extract(epoch from r.created_at)*1000)::bigint,
     'due',(select coalesce(sum(amount),0) from commissions c where c.provider_id=r.provider_id and c.status='due')) order by r.created_at desc)
     from commission_receipts r join providers p on p.id=r.provider_id
     where p_status='all' or r.status=p_status), '[]'::jsonb);
end $$;

create or replace function admin_receipt_img(p_code text, p_id uuid) returns text
language plpgsql stable security definer set search_path=public as $$
declare v text;
begin
  perform assert_admin(p_code);
  select img into v from commission_receipts where id=p_id;
  return v;
end $$;

create or replace function admin_receipt_decide(p_code text, p_id uuid, p_accept boolean, p_amount numeric default null, p_note text default '') returns integer
language plpgsql security definer set search_path=public as $$
declare r commission_receipts; rest numeric; n int := 0; c record;
begin
  perform assert_admin(p_code);
  select * into r from commission_receipts where id=p_id and status='pending' for update;
  if not found then raise exception 'not_found'; end if;
  if p_accept then
    rest := coalesce(p_amount, r.amount);
    for c in select id, amount from commissions where provider_id=r.provider_id and status='due' order by created_at loop
      exit when rest < c.amount;
      update commissions set status='paid', paid_at=now() where id=c.id;
      rest := rest - c.amount; n := n + 1;
    end loop;
    update commission_receipts set status='accepted', img=null, amount=coalesce(p_amount, amount), decided_at=now(), note=nullif(p_note,'') where id=p_id;
    insert into audit_log(action, provider_id, detail) values ('commission_paid', r.provider_id, n || ' عمولة (إيصال)');
    perform notif_add(r.provider_id,'commission_thanks','شكرًا لك، وصلتنا عمولتك 💙','تمت مراجعة الإيصال وتأكيد العمولة. نقدّر التزامك وأمانتك، واستمر في النجاح!');
  else
    update commission_receipts set status='rejected', img=null, decided_at=now(), note=nullif(p_note,'') where id=p_id;
    perform notif_add(r.provider_id,'receipt_rejected','لم يُقبل الإيصال', coalesce(nullif(p_note,''),'تعذّر التحقق من الإيصال. أعد رفعه بصورة أوضح ورقم عملية صحيح.'));
  end if;
  return n;
end $$;

-- حالة الإيصال ضمن بيانات العمولات
do $$ declare d text; begin
  select pg_get_functiondef('public.provider_commissions(uuid,text)'::regprocedure) into d;
  d := replace(d, $q$'whatsapp', coalesce((select value from app_settings where key = 'commission_whatsapp'), ''))$q$,
    $q$'whatsapp', coalesce((select value from app_settings where key = 'commission_whatsapp'), ''),
    'receipt', (select jsonb_build_object('status', x.status, 'amount', x.amount, 'note', x.note) from commission_receipts x where x.provider_id = p_id order by x.created_at desc limit 1))$q$);
  execute d;
end $$;

-- الشارة الرمادية: عند اكتمال الملف يُطلب المستند تلقائيًا + إشعار مرة واحدة
create or replace function trg_gray_pending() returns trigger language plpgsql set search_path=public as $$
begin
  if new.gray_status = 'none' and new.status = 'approved' and profile_pct(new) >= 100 then
    new.gray_status := 'doc_requested';
    if tg_op = 'UPDATE' then
      perform notif_add(new.id,'verify_doc','أكملت بياناتك 🎉','أحسنت! اكتمل ملفك بنسبة 100%. للحصول على شارة التوثيق الرمادية أرفق مستندًا يثبت هويتك. تراجعه الإدارة ويُحذف فورًا بعد المراجعة، والهدف حماية مستخدمي التطبيق من المحتالين.');
    end if;
  end if;
  return new;
end $$;

update providers set gray_status='doc_requested' where gray_status='pending' and status='approved';

-- عدّادات التنبيه
create or replace function admin_counts(p_code text) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform assert_admin(p_code);
  return jsonb_build_object(
    'join', (select count(*) from providers where status='pending'),
    'badges', (select count(*) from providers where gray_status in ('pending','doc_sent') and status='approved'),
    'custom', (select count(*) from custom_services where status='pending'),
    'commissions', (select count(*) from commissions where status='due'),
    'unpaid', _unpaid_jobs(),
    'disputes', (select count(*) from disputes where status='pending'),
    'receipts', (select count(*) from commission_receipts where status='pending'),
    'namechg', (select count(*) from name_change_requests where status='pending') + (select count(*) from contact_change_requests where status='pending'),
    'appeals', (select count(*) from ban_appeals where status='pending'),
    'reports', (select count(*) from reports where status<>'resolved'),
    'issues', (select count(*) from issue_reports where status<>'resolved'));
end $$;

-- نص الخصوصية
update app_settings set value = replace(value, '- لا نحتفظ بصور الهويات الشخصية.', E'- مستندات التوثيق وإيصالات دفع العمولة نستخدمها للتحقق فقط، ويحذف الملف بشكل فوري بعد المراجعة، والهدف منه حماية مستخدمي التطبيق من المحتالين. لا نحتفظ بصور الهويات أو الإيصالات.') where key='legal_privacy';
