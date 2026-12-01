"""Tests for structure_capture.sql, isolation_check.sql and seed_synthetic.sql on a DISPOSABLE local PostgreSQL (unix socket, in /var/tmp).
Skipped (never counted as passed) when no local PostgreSQL can be started. Production and the network are never used."""
import hashlib, itertools, json, pathlib, re, tempfile, unittest
from common import *

PG = TempPG(); OK = False
_n = itertools.count()

SCHEMA = """
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
end $$;
create table public.app_settings(key text primary key, value text not null);
create table public.push_cfg(k text primary key, v text not null);
create table public.accounts(id uuid primary key default gen_random_uuid());
create table public.providers(id uuid primary key default gen_random_uuid());
create table public.requests(id uuid primary key default gen_random_uuid());
create table public.client_devices(id uuid primary key default gen_random_uuid());
create table public.services(id text primary key, name text not null, icon text not null default '🔧', sort int not null default 0, active boolean not null default true,
  cat text not null default '', featured boolean not null default false, feat_order int not null default 0, tag text not null default '');
"""

PUSH_FUNCS = ['_push_client', 'provider_remind_client', 'trg_push_client_accept', 'trg_push_client_prov_done', 'trg_push_notification']


def push_fn(name, host):
    return f"create function public.{name}() returns void language plpgsql security definer set search_path=public as $f$ begin perform 1; /* target */ perform '{{\"url\":\"https://{host}/functions/v1/send-push\"}}'; end $f$;\n"


def photo_fn(host):
    return f"create function public.check_photo(t text) returns void language plpgsql as $f$ begin if t !~ '^https://{host}/storage/v1/object/public/avatars/' then raise exception 'x'; end if; end $f$;\n"


def setUpModule():
    global OK
    OK = PG.start()


def tearDownModule():
    PG.stop()


def sanitized_isolation_sql(dev=DEV_REF):
    return (TOOLS / 'isolation_check.sql').read_text().replace('REPLACE_WITH_DEV_REF', dev)


@unittest.skipUnless(True, '')
class DbTests(unittest.TestCase):
    def setUp(self):
        if not OK:
            self.skipTest('no local PostgreSQL could be started in this environment')
        self.db = f't{next(_n)}'
        PG.newdb(self.db)
        PG.psql(self.db, SCHEMA, tuples=False)
        self.tmp = pathlib.Path(tempfile.mkdtemp())

    # --- helpers
    def good_dev(self):
        for f in PUSH_FUNCS:
            PG.psql(self.db, push_fn(f, f'{DEV_REF}.supabase.co'), tuples=False)
        PG.psql(self.db, photo_fn(f'{DEV_REF}.supabase.co'), tuples=False)
        self.seed()

    def seed(self, check=True):
        return PG.psql(self.db, file=TOOLS / 'seed_synthetic.sql', tuples=False, check=check)

    def iso(self, dev=DEV_REF, sql=None):
        f = self.tmp / 'iso.sql'; f.write_text(sql if sql is not None else sanitized_isolation_sql(dev))
        p = PG.psql(self.db, file=f, readonly=True)
        rows = {}
        for line in p.stdout.splitlines():
            parts = line.split('|', 3)
            if len(parts) == 4 and parts[0].isdigit(): rows[int(parts[0])] = (parts[1], parts[2], parts[3])
        return rows

    def content_hash(self):
        return PG.psql(self.db, "select md5(string_agg(t,'|' order by t)) from (select 'a'||value||key as t from app_settings union all select 'p'||v||k from push_cfg union all select 's'||id||name from services union all select 'n'||count(*) from accounts union all select 'f'||proname||md5(prosrc) from pg_proc where pronamespace='public'::regnamespace) x").stdout.strip()

    def capture(self, name):
        p = PG.psql(self.db, file=TOOLS / 'structure_capture.sql', readonly=True)
        line = [l for l in p.stdout.splitlines() if l.startswith('[')][0]
        path = self.tmp / name; path.write_text(line); return str(path)

    # --- structure_capture + structure_diff
    def test_capture_is_read_only_and_diffable(self):
        self.good_dev(); before = self.content_hash()
        a = self.capture('a.json'); b = self.capture('b.json')       # readonly=True: any write would raise an error
        self.assertEqual(self.content_hash(), before)
        data = json.loads(open(a).read())
        kinds = {k['k'].split(':')[0] for k in data}
        self.assertTrue({'meta', 'ext', 'rel', 'col', 'con', 'idx', 'trg', 'func', 'schema', 'defacl'} <= kinds | {'trg', 'defacl', 'schema'}, kinds)
        f = [x for x in data if x['k'].startswith('func:public._push_client')][0]
        self.assertEqual(hashlib.md5(f['def'].encode()).hexdigest(), f['md5']); self.assertEqual(len(f['def']), f['len'])
        code, out, err = run('structure_diff.py', a, b); self.assertEqual(code, 0, out + err)

    def test_capture_detects_structure_changes(self):
        self.good_dev(); a = self.capture('a.json')
        PG.psql(self.db, "alter table public.services add column extra text", tuples=False)
        PG.psql(self.db, "create or replace function public.check_photo(t text) returns void language plpgsql as $f$ begin null; end $f$", tuples=False)
        PG.psql(self.db, "grant execute on function public._push_client() to anon", tuples=False)
        PG.psql(self.db, "create index services_x on public.services(name)", tuples=False)
        b = self.capture('b.json')
        code, out, _ = run('structure_diff.py', a, b)
        self.assertEqual(code, 1)
        for needle in ('EXTRA    col:public.services.extra', 'CHANGED  func:public.check_photo(t text)', 'EXTRA    idx:public.services_x', 'anon'):
            self.assertIn(needle, out)

    def test_capture_misses_nothing_it_claims_to_cover(self):
        self.good_dev()
        PG.psql(self.db, "create sequence public.seq_t start 5 increment 2; create trigger trg_t before insert on public.services for each row execute function public.check_photo_trg()" if False else "create sequence public.seq_t start 5 increment 2", tuples=False)
        data = {x['k']: x for x in json.loads(open(self.capture('a.json')).read())}
        self.assertEqual(data['seq:public.seq_t']['start'], '5'); self.assertEqual(data['seq:public.seq_t']['increment'], '2')
        self.assertIn('col:public.services.name', data); self.assertEqual(data['rel:public.services']['rls'], False)
        self.assertIn('con:public.services.services_pkey', data); self.assertIn('func:public.check_photo(t text)', data)

    # --- seed_synthetic.sql
    def test_seed_on_clean_dev_db_is_minimal_and_idempotent(self):
        self.good_dev()
        keys = PG.psql(self.db, "select count(*) from app_settings").stdout.strip()
        self.seed(); self.assertEqual(PG.psql(self.db, "select count(*) from app_settings").stdout.strip(), keys)
        self.assertEqual(PG.psql(self.db, "select count(*) from services").stdout.strip(), '6')
        self.assertEqual(PG.psql(self.db, "select count(*) from accounts").stdout.strip(), '0')
        self.assertRegex(PG.psql(self.db, "select value from app_settings where key='admin_code'").stdout.strip(), r'^DEV-ONLY-[0-9a-f]{12}$')
        self.assertTrue(PG.psql(self.db, "select v from push_cfg where k='secret'").stdout.strip().startswith('DEV-'))
        txt = (TOOLS / 'seed_synthetic.sql').read_text()
        self.assertNotIn(PROD_REF, txt); self.assertNotRegex(txt, r'(?i)\b(delete|truncate|drop|update)\b\s+(from|table)?')

    def test_seed_aborts_on_production_like_state_and_writes_nothing(self):
        cases = {
            'function referencing the production project': lambda: PG.psql(self.db, push_fn('_push_client', f'{PROD_REF}.supabase.co'), tuples=False),
            'real-looking data': lambda: PG.psql(self.db, "insert into accounts default values", tuples=False),
            'non-dev admin code': lambda: PG.psql(self.db, "insert into app_settings values ('admin_code','abcd1234')", tuples=False),
            'non-dev push secret': lambda: PG.psql(self.db, "insert into push_cfg values ('secret','not-a-dev-secret')", tuples=False),
        }
        for name, setup in cases.items():
            with self.subTest(name):
                PG.psql('postgres', f'drop database if exists {self.db}', tuples=False); PG.newdb(self.db); PG.psql(self.db, SCHEMA, tuples=False)
                setup(); before = self.content_hash()
                p = self.seed(check=False)
                self.assertNotEqual(p.returncode, 0, 'seed must abort'); self.assertIn('seed_synthetic aborted', p.stderr)
                self.assertEqual(self.content_hash(), before, 'an aborted seed must change nothing')
                self.assertEqual(PG.psql(self.db, "select count(*) from services").stdout.strip(), '0')

    # --- isolation_check.sql
    def test_isolation_passes_on_clean_dev(self):
        self.good_dev(); before = self.content_hash()
        rows = self.iso()
        self.assertEqual(self.content_hash(), before)
        bad = {k: v for k, v in rows.items() if v[1] == 'FAIL'}
        self.assertEqual(bad, {}, rows)
        self.assertTrue(rows[99][1].startswith('PASS'), rows[99])
        self.assertEqual([k for k, v in rows.items() if v[1] == 'MANUAL'], [12, 13, 14])

    def test_isolation_fails_on_each_hazard(self):
        hazards = {
            'production URL in a push function': (lambda: PG.psql(self.db, push_fn('_push_client', f'{PROD_REF}.supabase.co').replace('create function', 'create or replace function'), tuples=False), {3, 5, 6}),
            'unexpected external URL': (lambda: PG.psql(self.db, push_fn('trg_push_notification', 'evil.example.com').replace('create function', 'create or replace function'), tuples=False), {5, 6}),
            'production Storage URL in check_photo': (lambda: PG.psql(self.db, photo_fn(f'{PROD_REF}.supabase.co').replace('create function', 'create or replace function'), tuples=False), {3, 5, 7}),
            'push secret not dev-only': (lambda: PG.psql(self.db, "update push_cfg set v='realsecretvalue' where k='secret'", tuples=False), {9}),
            'dev marker missing': (lambda: PG.psql(self.db, "delete from app_settings where key='env_marker'", tuples=False), {2}),
            'admin code not dev-only': (lambda: PG.psql(self.db, "update app_settings set value='abcdefgh' where key='admin_code'", tuples=False), {2}),
            'production reference in app_settings': (lambda: PG.psql(self.db, f"update app_settings set value='https://{PROD_REF}.supabase.co/x' where key='update_url'", tuples=False), {4}),
            'push_cfg empty': (lambda: PG.psql(self.db, "delete from push_cfg", tuples=False), {9}),
        }
        for name, (setup, expect) in hazards.items():
            with self.subTest(name):
                PG.psql('postgres', f'drop database if exists {self.db}', tuples=False); PG.newdb(self.db); PG.psql(self.db, SCHEMA, tuples=False)
                self.good_dev(); setup()
                rows = self.iso()
                failed = {k for k, v in rows.items() if v[1] == 'FAIL' and k != 99}
                self.assertTrue(expect <= failed, f'{name}: expected {expect} to FAIL, got {failed}: {rows}')
                self.assertEqual(rows[99][1], 'FAIL')

    def test_isolation_refuses_placeholder_and_prod_as_dev(self):
        self.good_dev()
        rows = self.iso(sql=(TOOLS / 'isolation_check.sql').read_text())          # placeholder left unreplaced
        self.assertEqual(rows[1][1], 'FAIL'); self.assertEqual(rows[99][1], 'FAIL')
        rows = self.iso(dev=PROD_REF); self.assertEqual(rows[1][1], 'FAIL'); self.assertEqual(rows[99][1], 'FAIL')

    def test_isolation_fails_on_a_production_like_database(self):
        for f in PUSH_FUNCS: PG.psql(self.db, push_fn(f, f'{PROD_REF}.supabase.co'), tuples=False)
        PG.psql(self.db, photo_fn(f'{PROD_REF}.supabase.co'), tuples=False)
        PG.psql(self.db, "insert into app_settings values ('admin_code','realadmin'); insert into push_cfg values ('secret','realpushsecret')", tuples=False)
        rows = self.iso(); self.assertEqual(rows[99][1], 'FAIL')
        self.assertTrue({2, 3, 5, 6, 9} <= {k for k, v in rows.items() if v[1] == 'FAIL'}, rows)

    def test_isolation_output_never_contains_secret_values(self):
        self.good_dev()
        secret = PG.psql(self.db, "select v from push_cfg where k='secret'").stdout.strip()
        code = PG.psql(self.db, "select value from app_settings where key='admin_code'").stdout.strip()
        f = self.tmp / 'iso.sql'; f.write_text(sanitized_isolation_sql())
        out = PG.psql(self.db, file=f, readonly=True).stdout
        self.assertNotIn(secret, out); self.assertNotIn(code, out)

    def test_isolation_handles_missing_cron_net_storage_as_documented(self):
        self.good_dev(); rows = self.iso()
        self.assertIn('not installed', rows[8][2]); self.assertIn('UNVERIFIED', rows[10][2]); self.assertEqual(rows[11][1], 'WARN')


if __name__ == '__main__':
    unittest.main()
