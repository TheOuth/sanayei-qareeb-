-- seed_synthetic.sql  (Phase 3.2-D) — SYNTHETIC, NON-SECRET seed for a FUTURE development database. NOT EXECUTED in any phase so far.
-- Contains: minimum app_settings keys, a dev marker, a dev-only push secret, a dev-only admin code, and 6 synthetic services.
-- It contains NO production data, NO production admin code, NO production push secret, NO real e-mails/phones/users/providers.
-- Synthetic conventions: e-mails end with .invalid; phone-like values contain 000000; service ids start with 'syn_'.
-- Safety: a guard block ABORTS the whole transaction if the database looks like production or already holds real data.
-- Non-destructive: only INSERT ... ON CONFLICT DO NOTHING (re-running changes nothing). No DELETE/TRUNCATE/UPDATE.
-- The dev admin code and the dev push secret are generated at seed time (random, prefix DEV-ONLY- / DEV-); read them in the DEV
-- project's dashboard (table app_settings / push_cfg) if a test needs them. They are not stored in this repository.
begin;

do $guard$
declare prod_ref text := 'pwqtvixj' || 'kpvyajqmfqpa';   -- split on purpose: sanitize_schema.py must not rewrite this guard
begin
  if exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and pg_get_functiondef(p.oid) ilike '%' || prod_ref || '%') then
    raise exception 'seed_synthetic aborted: function definitions still reference the production project (sanitize first / wrong database)';
  end if;
  if (select count(*) from accounts) + (select count(*) from providers) + (select count(*) from requests) + (select count(*) from client_devices) > 0 then
    raise exception 'seed_synthetic aborted: database already contains accounts/providers/requests/devices (looks like real data)';
  end if;
  if exists (select 1 from app_settings where key = 'admin_code' and value !~ '^DEV-ONLY-') then
    raise exception 'seed_synthetic aborted: an admin_code without the DEV-ONLY- prefix exists (looks like production)';
  end if;
  if exists (select 1 from push_cfg where v !~ '^DEV-') then
    raise exception 'seed_synthetic aborted: push_cfg holds a value without the DEV- prefix (looks like production)';
  end if;
end
$guard$;

-- dev marker (checked by isolation_check.sql)
insert into app_settings(key, value) values ('env_marker', 'DEV-SYNTHETIC-ENV') on conflict (key) do nothing;

-- dev-only admin code (>= 8 characters as required by admin_change_code); random, created once
insert into app_settings(key, value) values ('admin_code', 'DEV-ONLY-' || substr(md5(random()::text || clock_timestamp()::text), 1, 12)) on conflict (key) do nothing;

-- dev-only push secret (random, created once); the real value is never copied from anywhere
insert into push_cfg(k, v) values ('secret', 'DEV-' || md5(random()::text || clock_timestamp()::text) || md5(clock_timestamp()::text || random()::text)) on conflict (k) do nothing;

-- minimum non-secret settings (formats follow app_config/trg_commission/trg_check_price/state_closed/_pay_methods)
insert into app_settings(key, value) values
  ('commission_pct', '0'),
  ('commission_fixed', '1000'),
  ('commission_text', 'SYNTHETIC commission text for tests'),
  ('commission_whatsapp', '249000000000'),
  ('commission_account_no', '000000000000'),
  ('commission_account_name', 'SYNTHETIC ACCOUNT NAME'),
  ('pay_methods', '[]'),
  ('price_floor', '10000'),
  ('price_cap', '1000000'),
  ('closed_states', ''),
  ('min_build', '0'),
  ('latest_build', '0'),
  ('update_url', ''),
  ('update_msg', ''),
  ('support_whatsapp', '249000000000'),
  ('support_email', 'support@example.invalid'),
  ('legal_terms', 'SYNTHETIC terms text'),
  ('legal_privacy', 'SYNTHETIC privacy text'),
  ('legal_updated', '2000-01-01')
on conflict (key) do nothing;

-- synthetic service catalog (ids start with syn_, categories use existing category ids)
insert into services(id, name, icon, sort, active, cat, featured, feat_order, tag) values
  ('syn_home_1', 'خدمة تجريبية 1 (منزل)', '🔧', 1, true, 'home', true, 1, 'تجريبي'),
  ('syn_home_2', 'خدمة تجريبية 2 (منزل)', '🔌', 2, true, 'home', false, 0, ''),
  ('syn_cars_1', 'خدمة تجريبية 3 (سيارات)', '🚗', 3, true, 'cars', true, 2, 'تجريبي'),
  ('syn_cars_2', 'خدمة تجريبية 4 (سيارات)', '🛞', 4, true, 'cars', false, 0, ''),
  ('syn_edu_1', 'خدمة تجريبية 5 (تعليم)', '🎓', 5, true, 'education', false, 0, ''),
  ('syn_other_1', 'خدمة تجريبية 6 (أخرى)', '🛠️', 6, true, 'other', false, 0, '')
on conflict (id) do nothing;

commit;
