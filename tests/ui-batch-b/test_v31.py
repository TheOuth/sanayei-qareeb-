#!/usr/bin/env python3
"""Tests supabase-v31.sql on a DISPOSABLE local PostgreSQL (unix socket, /var/tmp). No production, no network.
assert_admin/rate_hit come from the archival snapshot (SNAP env); other helpers used by provider_public are STUBS (limits: not a full mirror)."""
import glob, os, pathlib, shutil, subprocess, tempfile, json
REPO = pathlib.Path(__file__).resolve().parents[2]
SNAP = pathlib.Path(os.environ.get('SNAP', REPO / 'db/snapshot/production'))
BIN = sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1]
D = pathlib.Path(tempfile.mkdtemp(prefix='v31_', dir='/var/tmp')); pre = []
if os.geteuid() == 0:
    os.chmod(D, 0o755); shutil.chown(D, 'postgres'); pre = ['runuser', '-u', 'postgres', '--']
def sh(*a, **k): return subprocess.run(list(a), capture_output=True, text=True, **k)
sh(*pre, f'{BIN}/initdb', '-D', str(D / 'd'), '-U', 'postgres', '--auth=trust')
sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-o', f"-c listen_addresses='' -c unix_socket_directories={D} -c port=54396 -c fsync=off", '-l', str(D / 'log'), '-w', 'start')
def psql(sql=None, f=None, check=True):
    c = ['psql', '-h', str(D), '-p', '54396', '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1'] + (['-c', sql] if sql is not None else ['-f', str(f)])
    r = subprocess.run(c, capture_output=True, text=True)
    if check and r.returncode: raise RuntimeError(r.stderr.strip())
    return r
def fail_msg(sql):
    r = psql(sql, check=False); return r.stderr.strip() if r.returncode else None
results = []
def ok(name, cond, d=''): results.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + (f' — {d}' if d and not cond else ''))
A = "'DEV-ONLY-test1234'"
def cfg(): return json.loads(psql("select app_config()").stdout)
try:
    psql("""create extension if not exists pgcrypto;
    do $$ begin create role anon nologin; create role authenticated nologin; exception when duplicate_object then null; end $$;
    create table app_settings(key text primary key, value text not null);
    insert into app_settings values ('admin_code','DEV-ONLY-test1234');
    create table rate_limits(k text primary key, n int not null default 0, win timestamptz not null default now());
    create table providers(id uuid primary key default gen_random_uuid(), name text not null default 'x', services text[] not null default '{}', state_id text, city_id text, hood text default '', experience int default 0, price int default 0, price_max int default 0, bio text default '', work_from text, work_to text, last_seen timestamptz, available boolean default true, photo text default '', verified boolean default false, username text, birth_date date, created_at timestamptz not null default now());
    create table requests(id uuid primary key default gen_random_uuid(), provider_id uuid, status text not null default 'new', prov_confirm text);
    -- stubs for provider_public helpers
    create function is_available(p providers) returns boolean language sql as $$ select true $$;
    create function in_hours(p providers) returns boolean language sql as $$ select true $$;
    create function job_count(i uuid) returns int language sql as $$ select count(*)::int from requests where provider_id=i and status='done' and prov_confirm='done' $$;
    create function provider_tier(p providers) returns text language sql as $$ select 'new' $$;
    create function provider_is_new(p providers) returns boolean language sql as $$ select false $$;
    create function state_closed(s text) returns boolean language sql as $$ select false $$;
    create function reply_stat(i uuid) returns jsonb language sql as $$ select '{"n":0,"fast":0}'::jsonb $$;
    create table reviews(provider_id uuid, stars int, success boolean);
    create function _pay_methods() returns jsonb language sql as $$ select '[]'::jsonb $$;""")
    for n in ['assert_admin', 'rate_hit']: psql(f=SNAP / '04_functions' / f'{n}.sql')
    psql(f=SNAP / '04_functions' / 'app_config.sql'); psql(f=SNAP / '04_functions' / 'admin_get_settings.sql'); psql(f=SNAP / '04_functions' / 'provider_public.sql')
    psql("insert into providers(name, created_at) values ('a', '2026-11-21 23:30:00+00'); insert into requests(provider_id,status,prov_confirm) select id,'done','done' from providers; insert into requests(provider_id,status,prov_confirm) select id,'new',null from providers; insert into requests(provider_id,status,prov_confirm) select id,'done','not_done' from providers;")
    base_keys = set(cfg().keys())
    psql(f=REPO / 'supabase-v31.sql'); psql(f=REPO / 'supabase-v31.sql')
    ok('migration applies and re-applies cleanly', True)
    c = cfg()
    ok('old config keys all preserved', base_keys <= set(c.keys()))
    ok('defaults: counter hidden and returns 0', c['show_done_count'] is False and c['done_count'] == 0)
    ok('defaults: play hidden, url empty', c['show_play'] is False and c['play_url'] == '')
    ok('wrong admin code rejected', fail_msg("select admin_save_store_settings('bad', '{}'::jsonb)") is not None)
    psql(f"select admin_save_store_settings({A}, '{{\"show_done_count\":true}}'::jsonb)")
    c = cfg(); ok('counter on: counts only status=done AND prov_confirm=done (1 of 3)', c['show_done_count'] is True and c['done_count'] == 1, str(c))
    psql(f"select admin_save_store_settings({A}, '{{\"show_done_count\":false}}'::jsonb)")
    c = cfg(); ok('counter off again hides number', c['show_done_count'] is False and c['done_count'] == 0)
    adm = json.loads(psql(f"select admin_get_settings({A})").stdout)
    ok('admin sees real count even when hidden', adm['admin_done_real'] == 1 and adm['admin_show_done'] is False)
    for u in ['http://play.google.com/store/apps/details?id=a', 'https://evil.com/play.google.com/', 'https://play.google.com.evil.com/x', 'javascript:alert(1)', 'https://play.google.com/a b']:
        ok(f'bad play url rejected: {u}', 'bad_play_url' in (fail_msg(f"select admin_save_store_settings({A}, jsonb_build_object('play_url', $u${u}$u$))") or ''))
    good = 'https://play.google.com/store/apps/details?id=net.saqapp.sanayei'
    psql(f"select admin_save_store_settings({A}, jsonb_build_object('play_url', '{good}'))")
    c = cfg(); ok('url saved but still hidden while show_play is off', c['show_play'] is False and c['play_url'] == '')
    psql(f"select admin_save_store_settings({A}, '{{\"show_play\":true}}'::jsonb)")
    c = cfg(); ok('play on + url => public config returns it', c['show_play'] is True and c['play_url'] == good)
    psql(f"select admin_save_store_settings({A}, jsonb_build_object('play_url', ''))")
    c = cfg(); ok('empty url => show_play false even if switch on', c['show_play'] is False and c['play_url'] == '')
    adm = json.loads(psql(f"select admin_get_settings({A})").stdout)
    ok('admin_get_settings keeps pay_methods and has raw play fields', 'pay_methods' in adm and adm['admin_show_play'] is True and adm['admin_play_url'] == '')
    psql(f"select admin_save_store_settings({A}, '{{}}'::jsonb)"); ok('empty payload is a no-op', True)
    j = json.loads(psql("select provider_public(p, null) from providers p").stdout)
    ok("provider_public has 'joined' as Khartoum date (UTC 23:30 -> next day)", j.get('joined') == '2026-11-22', str(j.get('joined')))
    ok('provider_public jobs unchanged (1)', j['jobs'] == 1)
    ok('anon can execute app_config and admin_save_store_settings', psql("select has_function_privilege('anon','app_config()','execute') and has_function_privilege('anon','admin_save_store_settings(text,jsonb)','execute')").stdout.strip() == 't')
    psql(f=REPO / 'supabase-v31.rollback.sql')
    c = cfg(); j = json.loads(psql("select provider_public(p, null) from providers p").stdout)
    ok('rollback restores old behaviour', 'show_play' not in c and 'joined' not in j and psql("select count(*) from pg_proc where proname='admin_save_store_settings'").stdout.strip() == '0')
finally:
    sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-m', 'immediate', 'stop'); shutil.rmtree(D, ignore_errors=True)
print(f'{sum(results)}/{len(results)} passed'); raise SystemExit(0 if all(results) else 1)
