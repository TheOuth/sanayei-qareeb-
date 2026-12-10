-- v34: تأمين كود الإدارة: تخزينه مشفّراً (SHA-256 مع ملح) وتبطيء التخمين المتوازي
insert into app_settings(key,value) values ('admin_code_salt','e957cf00a4aa4d90ea27334839e34a6f'),('admin_code_hash','61a49d6c9d30aa4d8c015e269fb99376133ff4aa9051dc949553570ee4787fd0')
  on conflict (key) do update set value = excluded.value;
delete from app_settings where key = 'admin_code';

create or replace function _admin_hash(p_code text, p_salt text) returns text
language sql immutable set search_path = public as $$ select encode(sha256(convert_to(p_salt || coalesce(p_code,''), 'utf8')), 'hex') $$;

create or replace function assert_admin(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare v_ok boolean;
begin
  select _admin_hash(p_code, (select value from app_settings where key='admin_code_salt')) = (select value from app_settings where key='admin_code_hash') into v_ok;
  if p_code is null or length(p_code) > 128 or not coalesce(v_ok, false) then
    -- قفل عام: كل المحاولات الخاطئة تُنفَّذ واحدة بعد الأخرى مهما تعدّدت الطلبات المتوازية
    perform pg_advisory_xact_lock(7340034);
    perform pg_sleep(1.5);
    raise exception 'forbidden';
  end if;
end $$;

create or replace function admin_change_code(p_code text, p_new text) returns boolean
language plpgsql security definer set search_path = public as $$
declare s text := replace(gen_random_uuid()::text, '-', '');
begin
  perform assert_admin(p_code);
  if length(coalesce(p_new, '')) < 10 or length(p_new) > 128 then raise exception 'weak'; end if;
  update app_settings set value = s where key = 'admin_code_salt';
  update app_settings set value = _admin_hash(p_new, s) where key = 'admin_code_hash';
  return true;
end $$;
revoke all on function _admin_hash(text,text) from public, anon, authenticated;
