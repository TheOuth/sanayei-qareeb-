-- v47: عمولة لكل خدمة/قسم، سجل نشاط مقروء، نصوص الشروط والخصوصية جاهزة
create table if not exists public.commission_rules (kind text not null check (kind in ('service','cat')), key text not null, amount numeric not null check (amount >= 0 and amount <= 10000000), primary key (kind, key));
alter table public.commission_rules enable row level security;
revoke all on table public.commission_rules from public, anon, authenticated;

-- المبلغ الفعلي لخدمة: قاعدة الخدمة ثم قاعدة القسم ثم الافتراضي العام (0 = مجانية)
create or replace function public.commission_for(p_service text) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(
    (select amount from commission_rules where kind = 'service' and key = p_service),
    (select cr.amount from commission_rules cr join services s on s.cat = cr.key where cr.kind = 'cat' and s.id = p_service),
    coalesce(nullif((select value from app_settings where key = 'commission_fixed'), ''), '0')::numeric);
$$;
revoke execute on function public.commission_for(text) from public, anon, authenticated;

create or replace function public.trg_commission() returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare amt numeric; n int;
begin
  amt := commission_for(new.service);
  if amt > 0 then
    insert into commissions(provider_id, request_id, amount) values (new.provider_id, new.id, amt) on conflict (request_id) do nothing;
    get diagnostics n = row_count;
    if n > 0 then perform notif_add(new.provider_id, 'commission', 'رسالة من الإدارة', 'اضغط لقراءة الرسالة.'); end if;
  end if;
  return new;
end $function$;

create or replace function public.admin_commission_rules(p_code text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return jsonb_build_object(
    'default', coalesce(nullif((select value from app_settings where key = 'commission_fixed'), ''), '0')::numeric,
    'rules', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'key', key, 'amount', amount)) from commission_rules), '[]'::jsonb));
end $$;

-- p_amount null = حذف القاعدة (يرجع للافتراضي)، 0 = مجانية
create or replace function public.admin_set_commission_rule(p_code text, p_kind text, p_key text, p_amount numeric) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  if p_kind not in ('service','cat') or coalesce(p_key,'') = '' then raise exception 'invalid'; end if;
  if p_amount is null then
    delete from commission_rules where kind = p_kind and key = p_key;
  else
    if p_amount < 0 or p_amount > 10000000 then raise exception 'invalid'; end if;
    insert into commission_rules(kind, key, amount) values (p_kind, p_key, p_amount) on conflict (kind, key) do update set amount = excluded.amount;
  end if;
  return true;
end $$;
revoke execute on function public.admin_commission_rules(text), public.admin_set_commission_rule(text,text,text,numeric) from public;
grant execute on function public.admin_commission_rules(text), public.admin_set_commission_rule(text,text,text,numeric) to anon, authenticated;

-- كشف الدفعيات: المستحق الفعلي = مجموع عمولات الخدمات المنفذة (لا عدد الخدمات × مبلغ ثابت)
create or replace function public.admin_commission_ledger(p_code text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
begin
  perform assert_admin(p_code);
  return (select coalesce(jsonb_agg(x order by (x->>'jobs')::int desc, x->>'name'), '[]'::jsonb) from (
    select jsonb_build_object('provider_id', p.id, 'name', p.name, 'phone', p.phone,
      'jobs', (select count(*) from requests r where r.provider_id = p.id and r.status = 'done' and r.prov_confirm = 'done'),
      'owed', coalesce((select sum(c.amount) from commissions c where c.provider_id = p.id), 0),
      'paid', coalesce((select sum(c.amount) from commission_payments c where c.provider_id = p.id), 0),
      'pay_count', (select count(*) from commission_payments c where c.provider_id = p.id),
      'last_paid', (select (extract(epoch from max(c.paid_at)) * 1000)::bigint from commission_payments c where c.provider_id = p.id),
      'last_seq', (select c.seq from commission_payments c where c.provider_id = p.id order by c.paid_at desc limit 1),
      'last_note', (select c.note from commission_payments c where c.provider_id = p.id order by c.paid_at desc limit 1),
      'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'seq', c.seq, 'amount', c.amount, 'note', c.note, 'ts', (extract(epoch from c.paid_at) * 1000)::bigint) order by c.paid_at desc), '[]'::jsonb)
                   from (select * from commission_payments where provider_id = p.id order by paid_at desc limit 30) c)) x
    from providers p
    where exists (select 1 from requests r where r.provider_id = p.id and r.status = 'done' and r.prov_confirm = 'done')
       or exists (select 1 from commission_payments c where c.provider_id = p.id)) t);
end $function$;

-- سجل النشاط: اسم مقدم الخدمة مع كل حدث
create or replace function public.admin_audit(p_code text, p_limit integer default 100) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(x) from (select a.at, a.action, a.provider_id, a.detail, (select name from providers where id = a.provider_id) as name from audit_log a order by a.id desc limit least(coalesce(p_limit,100), 300)) x), '[]'::jsonb);
end $function$;

-- رسالة العمولة تستخدم {amount} (المبلغ الفعلي لكل خدمة)
update app_settings set value = replace(value, '{5,000}', '{amount}') where key = 'commission_text' and value like '%{5,000}%';

-- نصوص الشروط والخصوصية جاهزة (تُحدَّث من لوحة التحكم)
insert into app_settings(key, value) values ('legal_privacy', $lp$## من نحن
- زول قريب تطبيق يربط طالب الخدمة بأقرب مقدم خدمة في منطقته، ويتم التواصل بينهما بالاتصال أو الواتساب مباشرة. نحترم خصوصيتك، وهذه الصفحة توضح ما نجمعه ولماذا.

## البيانات التي نجمعها
- من مقدم الخدمة: الاسم، الهاتف والواتساب، تاريخ الميلاد (للتحقق من العمر ومنع تكرار الحسابات المحظورة)، الولاية والمدينة والحي، الموقع التقريبي عند التسجيل، المهارات، سنوات الخبرة، السعر، النبذة، أوقات العمل، والصورة الشخصية.
- من طالب الخدمة: معرّف عشوائي مجهول محفوظ في جهازه (بلا اسم ولا هاتف)، وسجل الطلبات والتقييمات التي يرسلها. موقعه يُستخدم لحساب المسافة فقط.
- لا نحتفظ بصور الهويات الشخصية.

## لماذا نستخدمها
- عرض أقرب مقدم خدمة وحساب المسافة التقريبية.
- تمكين التواصل بين الطرفين وإرسال إشعارات الطلبات.
- عرض التقييمات والخدمات المكتملة وحساب الشارات.
- مراجعة الحسابات ومعالجة البلاغات ومنع المخالفات.

## من يرى بياناتك
- يظهر هاتف مقدم الخدمة وواتسابه لطالب الخدمة بعد أن يقبل مقدم الخدمة الطلب فقط.
- الموقع الدقيق لمقدم الخدمة لا يظهر لأحد؛ تظهر المسافة التقريبية.
- موقع طالب الخدمة لا يُرسل لمقدم الخدمة.
- مدير التطبيق يطّلع على بيانات التسجيل لمراجعتها.
- لا نبيع بياناتك ولا نشاركها مع جهات إعلانية.

## الموقع والإشعارات
- نطلب الموقع عند الحاجة فقط ولا نتتبعك في الخلفية، ويمكنك رفض الإذن واختيار موقعك يدويًا. الإشعارات تُستخدم لتنبيهك بالطلبات والرسائل المهمة، ويمكنك إيقافها من إعدادات الهاتف.

## التخزين والأمان
- تُحفظ البيانات في قاعدة بيانات مؤمَّنة، وتُحفظ على جهازك إعداداتك فقط (دورك، آخر موقع، معرّفك المجهول). كلمات السر لا تُخزَّن نصًّا.

## الحظر وحفظ بيانات المخالفين
- عند حظر حساب لمخالفة القوانين نحتفظ بالحد الأدنى من بياناته (الهاتف/البريد/الاسم وتاريخ الميلاد) لمنع إعادة التسجيل بالمخالفة، حتى لو حُذف الحساب.

## حذف بياناتك
- يمكنك حذف حسابك من داخل التطبيق (ملفي ← حذف الحساب)، أو طلب الحذف من الدعم، ويتم الحذف خلال 7 أيام عدا ما يلزم لمنع المخالفات كما ورد أعلاه.

## الأطفال
- التطبيق لمن هم 18 سنة فأكثر.$lp$) on conflict (key) do update set value = excluded.value where coalesce(app_settings.value, '') = '';
insert into app_settings(key, value) values ('legal_terms', $lt$## الاستخدام العام
- التطبيق وسيط للتعارف بين طالب الخدمة ومقدم الخدمة، وليس طرفًا في الاتفاق بينهما ولا يضمن جودة العمل. الخدمة مجانية للزبائن.
- يجب أن تكون المعلومات المسجّلة صحيحة وخاصة بك، ويُمنع انتحال الشخصية أو تكرار الحسابات.

## السلامة والدفع
- لا تحوّل أي مبلغ ولا تدفع قبل انتهاء الخدمة وتسلّمها؛ الدفع يكون وجهًا لوجه.
- تجنّب مشاركة بياناتك البنكية أو أي رموز تحقق مع أي شخص.
- أبلغ عن أي سلوك مريب من زر البلاغ في صفحة مقدم الخدمة.
- على مقدم الخدمة ألا يشتري أي شيء على حسابه الخاص قبل الاتفاق مع الزبون وسداد ثمنه، وألا ينفّذ خدمات في مناطق غير آمنة أو أماكن مشبوهة، وأن يختار أوقاتًا آمنة لتنفيذ الخدمات ويحافظ على نفسه.
- التطبيق غير مسؤول عن أي تصرفات أو معاملات مالية أو لقاءات تتم خارج هذه التعليمات.

## الطلبات وإتمام الخدمة
- يقبل مقدم الخدمة الطلب أو يعتذر عنه، ولا يُحتسب الطلب خدمة مكتملة إلا بتأكيد الطرفين.
- إنهاء الخدمة بالاتفاق خارج التطبيق دون إعلامه، أو التحايل على تأكيد الإكمال، مخالفة قد تعرّض الحساب للإيقاف أو الحظر.
- التقييم اختياري ويجب أن يكون صادقًا ولائقًا. تُحذف التقييمات المسيئة أو المزوّرة.

## عمولة مقدم الخدمة
- يدفع مقدم الخدمة للإدارة عمولة عن كل خدمة مكتملة بتأكيد الطرفين، وقيمتها تحددها الإدارة وتختلف حسب نوع الخدمة (وقد تُعفى بعض الخدمات منها)، وتظهر له داخل التطبيق. لا تؤخذ أي عمولة من الزبون.
- عند استحقاق العمولة تظهر رسالة بطريقة السداد، ويرسل مقدم الخدمة إشعار الدفع للإدارة، وتبقى الرسالة حتى تؤكد الإدارة الاستلام.
- التأخر المتكرر في سداد العمولة قد يؤدي إلى تنبيهات ثم تقييد الظهور أو الإيقاف.

## الشارات والترتيب
- تُمنح الشارات حسب عدد الخدمات المكتملة وسلوك الحساب، ويتأثر ترتيب الظهور بالخدمات المكتملة والتقييم وسرعة الرد. قد تُسحب الشارة عند المخالفة.

## الحظر والطعن
- يجوز للإدارة إيقاف أو حظر أي حساب يخالف هذه القوانين. المحظور لا يستطيع التسجيل مجددًا برقمه أو بريده أو ببياناته.
- يستطيع صاحب الحساب المحظور تقديم طعن من صفحة الحظر، وتراجعه الإدارة، وقد يُستعاد الحساب إذا لم تكن المخالفة جسيمة.

## الحسابات غير النشطة
- يُحذف الحساب الذي لا يُسجَّل الدخول إليه لمدة 6 أشهر متواصلة (180 يومًا).
- قبل الحذف بـ 10 أيام نرسل تذكيرًا إلى بريدك المسجّل (إن وُجد) وإشعارًا داخل التطبيق؛ يكفي أن تفتح التطبيق وتسجّل الدخول ليبقى حسابك.

## تعديل القوانين
- قد نحدّث هذه القوانين عند الحاجة، واستمرارك في استخدام التطبيق يعني موافقتك على النسخة المحدّثة.$lt$) on conflict (key) do update set value = excluded.value where coalesce(app_settings.value, '') = '';
