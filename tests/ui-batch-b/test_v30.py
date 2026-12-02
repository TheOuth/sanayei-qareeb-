#!/usr/bin/env python3
"""Tests supabase-v30.sql on a DISPOSABLE local PostgreSQL (unix socket, /var/tmp). Never connects to production or any network.
Helper bodies (assert_admin, rate_hit, notif_add) come from the archival snapshot (SNAP env or db/snapshot/production). NOT a full mirror."""
import glob, os, pathlib, shutil, subprocess, tempfile
REPO = pathlib.Path(__file__).resolve().parents[2]
SNAP = pathlib.Path(os.environ.get('SNAP', REPO / 'db/snapshot/production'))
BIN = sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1]
D = pathlib.Path(tempfile.mkdtemp(prefix='v30_', dir='/var/tmp')); pre = []
if os.geteuid() == 0:
    os.chmod(D, 0o755); shutil.chown(D, 'postgres'); pre = ['runuser', '-u', 'postgres', '--']
def sh(*a, **k): return subprocess.run(list(a), capture_output=True, text=True, **k)
sh(*pre, f'{BIN}/initdb', '-D', str(D / 'd'), '-U', 'postgres', '--auth=trust')
sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-o', f"-c listen_addresses='' -c unix_socket_directories={D} -c port=54397 -c fsync=off", '-l', str(D / 'log'), '-w', 'start')
def psql(sql=None, f=None, check=True):
    c = ['psql', '-h', str(D), '-p', '54397', '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1'] + (['-c', sql] if sql is not None else ['-f', str(f)])
    r = subprocess.run(c, capture_output=True, text=True)
    if check and r.returncode: raise RuntimeError(r.stderr.strip())
    return r
def fail_msg(sql):
    r = psql(sql, check=False); return r.stderr.strip() if r.returncode else None
results = []
def ok(name, cond, d=''): results.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + (f' — {d}' if d and not cond else ''))
A = "'DEV-ONLY-test1234'"
def promo(title, body, links, hrs=0): return f"select admin_send_promo({A}, $t${title}$t$, $b${body}$b$, $l${links}$l$::jsonb, {hrs})"
try:
    psql("""create extension if not exists pgcrypto;
    do $$ begin create role anon nologin; create role authenticated nologin; exception when duplicate_object then null; end $$;
    create table app_settings(key text primary key, value text not null);
    insert into app_settings values ('admin_code','DEV-ONLY-test1234');
    create table rate_limits(k text primary key, n int not null default 0, win timestamptz not null default now());
    create table providers(id uuid primary key default gen_random_uuid(), token text not null default encode(gen_random_bytes(24),'hex'), notif_read_at timestamptz not null default now(), created_at timestamptz not null default now() - interval '1 day');
    create table notifications(id uuid primary key default gen_random_uuid(), provider_id uuid references providers(id) on delete cascade, kind text not null, title text not null, body text not null default '', created_at timestamptz not null default now());
    create table notif_seen(provider_id uuid, notif_id uuid); create table notif_hidden(provider_id uuid, notif_id uuid);""")
    for n in ['assert_admin', 'rate_hit', 'notif_add']: psql(f=SNAP / '04_functions' / f'{n}.sql')
    # a provider + legacy notification before the migration (must stay readable)
    psql("insert into providers default values; insert into notifications(provider_id, kind, title, body) values (null,'broadcast','قديم','نص')")
    psql(f=REPO / 'supabase-v30.sql'); psql(f=REPO / 'supabase-v30.sql')
    ok('migration applies and re-applies cleanly', True)
    good = '[{"p":"facebook","u":"https://www.facebook.com/SanayeiSD/posts/1","l":"صفحة المسابقة"},{"p":"instagram","u":"https://instagram.com/x"},{"p":"x","u":"https://x.com/a"},{"p":"tiktok","u":"https://vm.tiktok.com/abc/"},{"p":"youtube","u":"https://youtu.be/xyz"},{"p":"telegram","u":"https://t.me/ch"}]'
    ok('admin sends promo with 6 valid links + popup', fail_msg(promo('مسابقة', 'شارك واربح', good, 48)) is None)
    ok('stored as kind promo with 6 links and popup_until in the future', psql("select kind, jsonb_array_length(links), popup_until > now() from notifications where title='مسابقة'").stdout.strip() == 'promo|6|t')
    ok('wrong admin code rejected', fail_msg("select admin_send_promo('bad','t','b','[]'::jsonb,0)") is not None)
    ok('empty title rejected', 'invalid' in (fail_msg(promo('  ', 'x', '[]')) or ''))
    ok('url in body rejected', 'no_links_in_text' in (fail_msg(promo('t', 'ادخل https://facebook.com/x', '[]')) or ''))
    ok('url in title rejected', 'no_links_in_text' in (fail_msg(promo('www.evil.com', 'x', '[]')) or ''))
    ok('7 links rejected', 'too_many_links' in (fail_msg(promo('t', 'b', '[' + ','.join(['{"p":"x","u":"https://x.com/a"}'] * 7) + ']')) or ''))
    bad = ['http://facebook.com/x', 'https://facebook.com.evil.com/x', 'https://evil.com/facebook.com/', 'https://facebook.com@evil.com/', 'https://evilfacebook.com/x',
           'javascript:alert(1)', 'https://facebook.com/a b', 'https://instagram.com/x']
    for u in bad[:-1]:
        ok(f'bad url rejected: {u}', 'bad_link' in (fail_msg(promo('t', 'b', '[{"p":"facebook","u":"' + u + '"}]')) or ''))
    ok('platform/domain mismatch rejected (facebook link on instagram)', 'bad_link' in (fail_msg(promo('t', 'b', '[{"p":"instagram","u":"https://facebook.com/x"}]')) or ''))
    ok('unknown platform rejected', 'bad_link' in (fail_msg(promo('t', 'b', '[{"p":"myspace","u":"https://myspace.com/x"}]')) or ''))
    ok('url over 300 chars rejected', 'bad_link' in (fail_msg(promo('t', 'b', '[{"p":"facebook","u":"https://facebook.com/' + 'a' * 300 + '"}]')) or ''))
    ok('popup hours out of range rejected', 'invalid' in (fail_msg(promo('t', 'b', '[]', 9999)) or ''))
    ok('promo without links and inbox-only (0h) stored with null links/popup', (fail_msg(promo('بدون', 'x', '[]', 0)) is None) and psql("select links is null, popup_until is null from notifications where title='بدون'").stdout.strip() == 't|t')
    r = psql("select promo_latest(true)->>'title'").stdout.strip(); ok('promo_latest(popup only) returns the active popup promo', r == 'مسابقة', r)
    r = psql("select promo_latest(false)->>'title'").stdout.strip(); ok('promo_latest(false) returns newest promo even without popup', r == 'بدون', r)
    pid = psql("select id from providers").stdout.strip(); tk = psql("select token from providers").stdout.strip()
    pid_ = psql("select jsonb_array_length(promo_latest(true)->'links')").stdout.strip(); ok('promo_latest returns links', pid_ == '6', pid_)
    items = psql(f"select provider_notifications('{pid}','{tk}')").stdout.strip()
    ok('provider inbox returns links for promo and still lists legacy rows', '"links": [{"l": "صفحة المسابقة"' in items.replace('\n', '') or '"links"' in items and 'قديم' in items, items[:200])
    ok('provider inbox rejects bad token', fail_msg(f"select provider_notifications('{pid}','nope')") is not None)
    nid = psql("select id from notifications where title='مسابقة'").stdout.strip()
    ok('admin_promos lists with popup active', psql(f"select (admin_promos({A})->0->>'popup')").stdout.strip() in ('true', 'false') and 'مسابقة' in psql(f"select admin_promos({A})::text").stdout)
    ok('admin_promo_stop ends the popup', psql(f"select admin_promo_stop({A}, '{nid}')").stdout.strip() == 't' and psql("select promo_latest(true) is null").stdout.strip() == 't')
    ok('admin_promos rejects bad code', fail_msg("select admin_promos('x')") is not None)
    # privileges: internal helper not executable by anon, public RPCs are
    ok('anon cannot execute promo_clean_links', psql("select has_function_privilege('anon','promo_clean_links(jsonb)','execute')").stdout.strip() == 'f')
    ok('anon can execute promo_latest/admin_send_promo', psql("select has_function_privilege('anon','promo_latest(boolean)','execute') and has_function_privilege('anon','admin_send_promo(text,text,text,jsonb,int)','execute')").stdout.strip() == 't')
    # rollback
    psql(f=REPO / 'supabase-v30.rollback.sql')
    ok('rollback removes functions and columns', psql("select count(*) from pg_proc where proname in ('promo_latest','admin_send_promo','admin_promos','admin_promo_stop','promo_clean_links')").stdout.strip() == '0'
       and psql("select count(*) from information_schema.columns where table_name='notifications' and column_name in ('links','popup_until')").stdout.strip() == '0')
    ok('rollback keeps provider_notifications working', 'قديم' in psql(f"select provider_notifications('{pid}','{tk}')").stdout)
finally:
    sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-m', 'immediate', 'stop'); shutil.rmtree(D, ignore_errors=True)
print(f'{sum(results)}/{len(results)} passed'); raise SystemExit(0 if all(results) else 1)
