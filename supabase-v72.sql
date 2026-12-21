-- v72: تنبيهات الإدارة على جوال المدير عبر حساب مقدم خدمة واحد (للتنبيه فقط، بلا صلاحيات).
-- الإعداد: app_settings.alert_provider (غير ظاهر في app_config). الأحداث: طلب انضمام، وثيقة توثيق للمراجعة، بلاغ، نزاع.
create or replace function _admin_alert(p_kind text, p_title text, p_body text, p_plural text) returns void
language plpgsql security definer set search_path = public as $$
declare t uuid; n int; r notifications;
begin
  select nullif((select value from app_settings where key = 'alert_provider'), '')::uuid into t;
  if t is null or not exists (select 1 from providers where id = t) then return; end if;
  select * into r from notifications where provider_id = t and kind = 'admin:' || p_kind and created_at > now() - interval '3 minutes' order by created_at desc limit 1;
  if found then
    n := coalesce(nullif(substring(r.title from '^\d+'), '')::int, 1) + 1;
    update notifications set title = n || ' ' || p_plural, body = 'افتح لوحة الإدارة للمراجعة' where id = r.id;
  else
    perform notif_add(t, 'admin:' || p_kind, p_title, p_body);
  end if;
exception when others then null;
end $$;
revoke all on function _admin_alert(text, text, text, text) from public, anon, authenticated;

create or replace function trg_alert_join() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending' then perform _admin_alert('join', 'طلب انضمام جديد', left(coalesce(new.name, ''), 60), 'طلبات انضمام جديدة'); end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_join on providers;
create trigger alert_join after insert on providers for each row execute function trg_alert_join();

create or replace function trg_alert_doc() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.gray_status = 'doc_sent' and old.gray_status is distinct from 'doc_sent' then perform _admin_alert('doc', 'وثيقة توثيق للمراجعة', left(coalesce(new.name, ''), 60), 'وثائق توثيق للمراجعة'); end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_doc on providers;
create trigger alert_doc after update of gray_status on providers for each row execute function trg_alert_doc();

create or replace function trg_alert_report() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.anon_id is distinct from 'admin:manual' then
    perform _admin_alert('report', 'بلاغ جديد', coalesce((select left(name, 60) from providers where id = new.provider_id), ''), 'بلاغات جديدة');
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_report on reports;
create trigger alert_report after insert on reports for each row execute function trg_alert_report();

create or replace function trg_alert_dispute() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform _admin_alert('dispute', 'نزاع جديد', coalesce((select left(name, 60) from providers where id = new.provider_id), ''), 'نزاعات جديدة');
  return new;
exception when others then return new;
end $$;
drop trigger if exists alert_dispute on disputes;
create trigger alert_dispute after insert on disputes for each row execute function trg_alert_dispute();

create or replace function admin_alert_get(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin(p_code);
  return (select jsonb_build_object('id', p.id, 'name', p.name, 'phone', p.phone) from providers p
          where p.id = nullif((select value from app_settings where key = 'alert_provider'), '')::uuid);
end $$;

create or replace function admin_alert_set(p_code text, p_phone text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ph text; pr providers;
begin
  perform assert_admin(p_code);
  if coalesce(trim(p_phone), '') = '' then
    delete from app_settings where key = 'alert_provider';
    return null;
  end if;
  ph := norm_phone(p_phone);
  select * into pr from providers where phone = ph limit 1;
  if not found then raise exception 'not_found'; end if;
  insert into app_settings(key, value) values ('alert_provider', pr.id::text) on conflict (key) do update set value = excluded.value;
  perform notif_add(pr.id, 'admin:test', 'تم ربط تنبيهات الإدارة', 'ستصلك هنا تنبيهات طلبات الانضمام والوثائق والبلاغات والنزاعات.');
  return jsonb_build_object('id', pr.id, 'name', pr.name, 'phone', pr.phone);
end $$;

create or replace function admin_alert_test(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  perform assert_admin(p_code);
  select nullif((select value from app_settings where key = 'alert_provider'), '')::uuid into t;
  if t is null then return false; end if;
  perform notif_add(t, 'admin:test', 'تنبيه تجريبي', 'إذا وصلك هذا الإشعار فالتنبيهات تعمل.');
  return true;
end $$;
