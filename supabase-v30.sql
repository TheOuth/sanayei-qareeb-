-- ===== v30: إشعارات غنية — روابط المنصات تُخفى خلف بطاقات + نافذة عند فتح التطبيق =====
-- لا يمس trg_push_notification ولا دالة send-push: الإدراج في notifications يشغّل الـ push الحالي كما هو (kind = 'promo').
-- الأعمدة الجديدة اختيارية، فالتطبيقات القديمة تعرض الإشعار نصًا فقط.
alter table notifications add column if not exists links jsonb;
alter table notifications add column if not exists popup_until timestamptz;

-- تنظيف الروابط والتحقق منها: https فقط ومن نطاقات المنصات المعتمدة، حتى 6 روابط
create or replace function promo_clean_links(p jsonb) returns jsonb language plpgsql immutable set search_path = public as $$
declare r jsonb := '[]'::jsonb; e jsonb; pl text; u text; lb text; dom text;
begin
  if p is null or jsonb_typeof(p) <> 'array' then return '[]'::jsonb; end if;
  if jsonb_array_length(p) > 6 then raise exception 'too_many_links'; end if;
  for e in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(e) <> 'object' then raise exception 'bad_link'; end if;
    pl := lower(coalesce(e->>'p', '')); u := btrim(coalesce(e->>'u', '')); lb := left(btrim(coalesce(e->>'l', '')), 24);
    dom := case pl
      when 'facebook' then 'facebook\.com|fb\.com|fb\.me|fb\.watch'
      when 'instagram' then 'instagram\.com|instagr\.am'
      when 'tiktok' then 'tiktok\.com'
      when 'x' then 'x\.com|twitter\.com'
      when 'youtube' then 'youtube\.com|youtu\.be'
      when 'telegram' then 't\.me|telegram\.me'
      when 'whatsapp' then 'wa\.me|whatsapp\.com'
      else null end;
    if dom is null or length(u) > 300 or u ~ '\s' or u !~* ('^https://([a-z0-9-]+\.)*(' || dom || ')([/?#]|$)') then raise exception 'bad_link'; end if;
    r := r || jsonb_build_array(jsonb_build_object('p', pl, 'u', u, 'l', lb));
  end loop;
  return r;
end $$;
revoke execute on function promo_clean_links(jsonb) from public, anon, authenticated;

-- إرسال إشعار ترويجي (مسابقة...) لكل المستخدمين: push + جرس مقدمي الخدمة + نافذة اختيارية (p_popup_hours > 0)
create or replace function admin_send_promo(p_code text, p_title text, p_body text, p_links jsonb, p_popup_hours int default 0) returns boolean language plpgsql security definer set search_path = public as $$
declare l jsonb;
begin
  perform assert_admin(p_code);
  if coalesce(trim(p_title), '') = '' then raise exception 'invalid'; end if;
  if p_popup_hours is null or p_popup_hours < 0 or p_popup_hours > 720 then raise exception 'invalid'; end if;
  -- لا روابط داخل النص: الروابط تظهر فقط خلف البطاقات
  if coalesce(p_title, '') || ' ' || coalesce(p_body, '') ~* '(https?://|www\.)' then raise exception 'no_links_in_text'; end if;
  l := promo_clean_links(p_links);
  insert into notifications(provider_id, kind, title, body, links, popup_until)
  values (null, 'promo', left(trim(p_title), 120), left(coalesce(p_body, ''), 600), nullif(l, '[]'::jsonb), case when p_popup_hours > 0 then now() + make_interval(hours => p_popup_hours) end);
  return true;
end $$;

create or replace function admin_promos(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return coalesce((select jsonb_agg(x order by x.ts desc) from (
    select n.id, n.title, (extract(epoch from n.created_at) * 1000)::bigint ts, coalesce(n.popup_until > now(), false) popup, coalesce(jsonb_array_length(n.links), 0) nlinks
    from notifications n where n.kind = 'promo' order by n.created_at desc limit 15) x), '[]'::jsonb);
end $$;

create or replace function admin_promo_stop(p_code text, p_id uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  update notifications set popup_until = now() where id = p_id and kind = 'promo';
  return found;
end $$;

-- آخر إشعار ترويجي للجميع (حتى الزبون بلا حساب): p_popup_only = النافذة الفعّالة فقط
create or replace function promo_latest(p_popup_only boolean default false) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', n.id, 'title', n.title, 'body', n.body, 'links', coalesce(n.links, '[]'::jsonb), 'ts', (extract(epoch from n.created_at) * 1000)::bigint)
  from notifications n where n.kind = 'promo' and (not p_popup_only or n.popup_until > now()) order by n.created_at desc limit 1;
$$;

-- جرس مقدم الخدمة يعيد الروابط أيضًا (الباقي كما هو)
create or replace function provider_notifications(p_id uuid, p_token text, p_mark boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare pr providers; res jsonb;
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(x order by x.ts desc) from (
        select n.id, n.kind, n.title, n.body, n.links, (extract(epoch from n.created_at) * 1000)::bigint ts,
          (n.created_at > pr.notif_read_at and not exists (select 1 from notif_seen s where s.provider_id = p_id and s.notif_id = n.id)) as unread
        from notifications n where (n.provider_id = p_id or n.provider_id is null) and n.created_at > pr.created_at
          and not exists (select 1 from notif_hidden h where h.provider_id = p_id and h.notif_id = n.id)
        order by n.created_at desc limit 60) x), '[]'::jsonb)) into res;
  if p_mark then update providers set notif_read_at = now() where id = p_id; end if;
  return res;
end $$;

revoke execute on function admin_send_promo(text, text, text, jsonb, int), admin_promos(text), admin_promo_stop(text, uuid), promo_latest(boolean) from public, anon, authenticated;
grant execute on function admin_send_promo(text, text, text, jsonb, int), admin_promos(text), admin_promo_stop(text, uuid), promo_latest(boolean) to anon, authenticated;
