-- v54: نسخة احتياطية كاملة من لوحة التحكم (تصدير خام للجداول على دفعات)
-- مستثنى عمدًا: رموز مؤقتة (email_codes, pw_reset_codes, delete_codes, account_delete_codes)،
-- rate_limits، push_log، verify_docs (وثائق هوية تُحذف بعد 7 أيام)، push_cfg (سر الإشعارات).

create or replace function backup_tables() returns text[]
language sql immutable as $$
  select array[
    'accounts','providers','services','app_settings','commission_rules',
    'requests','commissions','commission_payments','reviews','reviews_hidden',
    'custom_services','notifications','notif_seen','notif_hidden',
    'name_change_requests','contact_change_requests','ban_appeals','bans',
    'reports','issue_reports','home_banners','reserved_usernames','audit_log',
    'device_tokens','client_devices'
  ]
$$;
revoke all on function backup_tables() from public, anon, authenticated;

create or replace function admin_backup_tables(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t text; n bigint; r jsonb := '[]'::jsonb;
begin
  perform assert_admin(p_code);
  foreach t in array backup_tables() loop
    execute format('select count(*) from public.%I', t) into n;
    r := r || jsonb_build_array(jsonb_build_object(
      't', t, 'n', n,
      'batch', case when t in ('providers','home_banners') then 20 else 500 end));
  end loop;
  return r;
end $$;

create or replace function admin_backup_rows(p_code text, p_table text, p_offset int, p_limit int)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare ord text; r jsonb;
begin
  perform assert_admin(p_code);
  if p_table is null or not (p_table = any (backup_tables())) then raise exception 'invalid'; end if;
  p_limit := least(greatest(coalesce(p_limit, 100), 1), 1000);
  p_offset := greatest(coalesce(p_offset, 0), 0);
  select string_agg(quote_ident(a.attname), ',' order by array_position(i.indkey::int2[], a.attnum))
    into ord
    from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey)
   where i.indrelid = ('public.' || quote_ident(p_table))::regclass and i.indisprimary;
  execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (select * from public.%I order by %s offset %s limit %s) t',
                 p_table, coalesce(ord, 'ctid'), p_offset, p_limit) into r;
  return r;
end $$;

grant execute on function admin_backup_tables(text) to anon, authenticated;
grant execute on function admin_backup_rows(text, text, int, int) to anon, authenticated;
