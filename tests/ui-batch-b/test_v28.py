#!/usr/bin/env python3
"""Tests supabase-v28.sql on a DISPOSABLE local PostgreSQL (unix socket, /var/tmp). Never connects to production or any network.
Real function bodies (assert_admin, rate_hit, check_*, norm_phone, notif_add, trg_gray_pending ...) are loaded from the archival snapshot
(db/snapshot/production, branch docs/phase-3-1b... or the path given by SNAP) into minimal tables. NOT a full mirror: see LIMITS in the report."""
import glob, json, os, pathlib, re, shutil, subprocess, sys, tempfile
REPO = pathlib.Path(__file__).resolve().parents[2]
SNAP = pathlib.Path(os.environ.get('SNAP', REPO / 'db/snapshot/production'))
BIN = sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1]
D = pathlib.Path(tempfile.mkdtemp(prefix='v28_', dir='/var/tmp')); pre = []
if os.geteuid() == 0:
    os.chmod(D, 0o755); shutil.chown(D, 'postgres'); pre = ['runuser', '-u', 'postgres', '--']
def sh(*a, **k): return subprocess.run(list(a), capture_output=True, text=True, **k)
sh(*pre, f'{BIN}/initdb', '-D', str(D / 'd'), '-U', 'postgres', '--auth=trust')
sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-o', f"-c listen_addresses='' -c unix_socket_directories={D} -c port=54398 -c fsync=off", '-l', str(D / 'log'), '-w', 'start')
def psql(sql=None, f=None, check=True):
    c = ['psql', '-h', str(D), '-p', '54398', '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1'] + (['-c', sql] if sql is not None else ['-f', str(f)])
    r = subprocess.run(c, capture_output=True, text=True)
    if check and r.returncode: raise RuntimeError(r.stderr.strip())
    return r
def fail_msg(sql):
    r = psql(sql, check=False); return r.stderr.strip() if r.returncode else None
results = []
def ok(name, cond, d=''): results.append(cond); print(('PASS ' if cond else 'FAIL ') + name + (f' — {d}' if d and not cond else ''))
try:
    psql("""create extension if not exists pgcrypto;
    do $$ begin create role anon nologin; create role authenticated nologin; create role service_role nologin; exception when duplicate_object then null; end $$;
    create table app_settings(key text primary key, value text not null);
    insert into app_settings values ('admin_code','DEV-ONLY-test1234');
    create table rate_limits(k text primary key, n int not null default 0, win timestamptz not null default now());
    create table providers(id uuid primary key default gen_random_uuid(), token text not null default encode(gen_random_bytes(24),'hex'), name text not null, phone text not null, whatsapp text not null,
      state_id text, city_id text, hood text not null default '', lat double precision, lng double precision, radius text, services text[] not null default '{}', experience int not null default 0,
      price int not null default 0, price_max int not null default 0, bio text not null default '', work_from text, work_to text, status text not null default 'pending', available boolean not null default false,
      password_hash text, photo text not null default '', verified boolean not null default false, birth_date date, email text, email_verified boolean not null default false,
      gray_status text not null default 'none', admin_note text not null default '');
    create table reports(id uuid primary key default gen_random_uuid(), provider_id uuid not null references providers(id) on delete cascade, anon_id text not null, reason text not null,
      status text not null default 'open' check (status in ('open','resolved')), created_at timestamptz not null default now(), reporter_name text not null default '');
    create table notifications(id uuid primary key default gen_random_uuid(), provider_id uuid references providers(id) on delete cascade, kind text not null, title text not null, body text not null default '', created_at timestamptz not null default now());
    create table custom_services(id uuid primary key default gen_random_uuid(), provider_id uuid, name text, note text);
    create function check_photo(t text) returns void language sql as $$ select $$;""")
    # real helper functions from the snapshot (comments stripped by psql)
    for n in ['assert_admin', 'rate_hit', 'norm_phone', 'check_birth', 'check_email', 'check_full_name', 'notif_add', 'trg_gray_pending', 'profile_pct', 'profile_missing', 'register_provider', 'apply_profile', 'trg_notif_provider']:
        try: psql(f=SNAP / '04_functions' / f'{n}.sql')
        except RuntimeError as e: print('LOAD FAIL', n, str(e)[:200]); raise
    psql("create trigger providers_gray_pending before insert or update on providers for each row execute function trg_gray_pending(); create trigger notif_provider_au after update of status, verified on providers for each row execute function trg_notif_provider();")
    # baseline (old behaviour)
    base = psql("select profile_pct(p) from (select row('a','b','c')::text) x, lateral (select null::providers p) y").stdout if False else ''
    psql(f=REPO / 'supabase-v28.sql')
    psql(f=REPO / 'supabase-v28.sql')  # idempotent re-run
    ok('migration applies and re-applies cleanly', True)
    A = "'DEV-ONLY-test1234'"
    reg = lambda extra='': f"""select register_provider(jsonb_build_object('name','أحمد محمد علي حسن','phone','0912345678','password','secret1','services',{extra or "jsonb_build_array('plumber')"},'state_id','khartoum','city_id','k1','experience',3,'price',1000,'price_max',2000,'bio','وصف طويل بما يكفي للاكتمال','from','08:00','to','18:00','birth_date','1990-01-01'))"""
    # (2) default available
    psql(reg()); ok('new provider is available=true by default', psql("select available from providers").stdout.strip() == 't')
    # (5) service limit
    e = fail_msg(reg("jsonb_build_array('a','b','c','d')")); ok('register_provider rejects 4 services', e and 'too_many_services' in e, e)
    ok('register_provider accepts 3 services', fail_msg(reg("jsonb_build_array('a','b','c')").replace('0912345678', '0912345679')) is None)
    pid, tk = psql("select id, token from providers order by phone limit 1").stdout.strip().split('|')
    e = fail_msg(f"select apply_profile('{pid}', '{{\"services\":[\"a\",\"b\",\"c\",\"d\"]}}'::jsonb, false)"); ok('apply_profile rejects 4 services for provider', e and 'too_many_services' in e, e)
    ok('apply_profile allows admin to set 4 services', fail_msg(f"select apply_profile('{pid}', '{{\"services\":[\"a\",\"b\",\"c\",\"d\"]}}'::jsonb, true)") is None)
    ok('apply_profile accepts 3 services', fail_msg(f"select apply_profile('{pid}', '{{\"services\":[\"a\",\"b\",\"c\"]}}'::jsonb, false)") is None)
    # (1) profile pct requires verified email
    psql(f"update providers set password_hash = crypt('x', gen_salt('bf')), photo='data:image/jpeg;base64,AAAA', hood='الحي', status='approved' where id='{pid}'")
    pct = lambda: int(psql(f"select profile_pct(p) from providers p where id='{pid}'").stdout.strip())
    gray = lambda: psql(f"select gray_status from providers where id='{pid}'").stdout.strip()
    ok('complete profile without verified email is capped at 90', pct() == 90, str(pct()))
    ok('gray_status stays none without verified email', gray() == 'none', gray())
    ok("profile_missing lists 'email'", 'email' in psql(f"select profile_missing(p) from providers p where id='{pid}'").stdout)
    psql(f"update providers set email='a@example.test' where id='{pid}'"); ok('unverified email still capped at 90', pct() == 90)
    psql(f"update providers set email_verified=true where id='{pid}'")
    ok('verified email gives 100', pct() == 100, str(pct())); ok('gray_status becomes pending once 100% and approved', gray() == 'pending', gray())
    ok("profile_missing no longer lists 'email'", 'email' not in psql(f"select profile_missing(p) from providers p where id='{pid}'").stdout)
    # (2) approval message
    psql(f"update providers set status='pending' where id='{pid}'; update providers set status='approved' where id='{pid}'")
    ok('approval notification is the welcome text', 'أهلًا بك في صنايعي قريب' in psql("select string_agg(body,'|') from notifications where title='تم قبول حسابك'").stdout)
    # (3) report counters
    for i in range(2): psql(f"insert into reports(provider_id, anon_id, reason, reporter_name) values ('{pid}','anon{i}','سبب','ز')")
    ok('admin_report_counts rejects wrong code', 'forbidden' in (fail_msg("select admin_report_counts('nope')") or '') or fail_msg("select admin_report_counts('nope')") is not None)
    psql(f"select admin_add_report({A}, '{pid}', '')")
    c = json.loads(psql(f"select admin_report_counts({A})").stdout)
    ok('counter shows total 3 (2 users + 1 manual), manual 1', c and c[0]['total'] == 3 and c[0]['manual'] == 1 and c[0]['open'] == 3, str(c))
    ok('admin_add_report rejects unknown provider', 'not_found' in (fail_msg(f"select admin_add_report({A}, gen_random_uuid(), 'x')") or ''))
    ok('admin_add_report rejects wrong code', fail_msg(f"select admin_add_report('bad', '{pid}', 'x')") is not None)
    # (6) name change
    nm = "'أحمد محمد علي الجديد'"
    ok('request_name_change rejects wrong token', 'forbidden' in (fail_msg(f"select request_name_change('{pid}','bad',{nm},'سبب كافٍ')") or ''))
    ok('request_name_change rejects 3-word name', 'full_name' in (fail_msg(f"select request_name_change('{pid}','{tk}','علي محمد حسن','سبب كافٍ')") or ''))
    ok('request_name_change rejects empty reason', 'invalid' in (fail_msg(f"select request_name_change('{pid}','{tk}',{nm},'')") or ''))
    ok('request_name_change accepts valid request', fail_msg(f"select request_name_change('{pid}','{tk}',{nm},'تصحيح الاسم حسب الهوية')") is None)
    ok('second pending request is rejected', 'already_pending' in (fail_msg(f"select request_name_change('{pid}','{tk}',{nm},'مرة أخرى')") or ''))
    st = json.loads(psql(f"select my_name_change('{pid}','{tk}')").stdout); ok('my_name_change shows pending', st['status'] == 'pending')
    lst = json.loads(psql(f"select admin_name_changes({A})").stdout); rid = lst[0]['id']; ok('admin sees the request with old and new name', lst[0]['old_name'].startswith('أحمد') and lst[0]['status'] == 'pending')
    ok('decide rejects wrong code', fail_msg(f"select admin_decide_name_change('bad','{rid}',true,'')") is not None)
    psql(f"select admin_decide_name_change({A},'{rid}',true,'مبروك')")
    ok('accepted: provider name changed', psql(f"select name from providers where id='{pid}'").stdout.strip() == 'أحمد محمد علي الجديد')
    ok('accepted: ✅ notification created', psql("select count(*) from notifications where kind='name_ok' and title like '✅%' and body like '%مبروك%'").stdout.strip() == '1')
    ok('deciding twice is rejected', 'already_decided' in (fail_msg(f"select admin_decide_name_change({A},'{rid}',false,'')") or ''))
    psql(f"select request_name_change('{pid}','{tk}','محمد أحمد علي حسن','سبب ثانٍ للتغيير')")
    rid2 = json.loads(psql(f"select admin_name_changes({A})").stdout)[0]['id']
    psql(f"select admin_decide_name_change({A},'{rid2}',false,'الاسم لا يطابق الهوية')")
    ok('rejected: name unchanged, ❌ notification with note', psql(f"select name from providers where id='{pid}'").stdout.strip() == 'أحمد محمد علي الجديد' and psql("select count(*) from notifications where kind='name_no' and title like '❌%' and body like '%الهوية%'").stdout.strip() == '1')
    # privileges of the new table / functions
    r = psql("select has_table_privilege('anon','name_change_requests','select'), has_table_privilege('authenticated','name_change_requests','insert'), has_function_privilege('anon','request_name_change(uuid,text,text,text)','execute'), (select relrowsecurity from pg_class where relname='name_change_requests')").stdout.strip()
    ok('new table: no direct table privileges for anon/authenticated, RLS on, RPC executable', r == 'f|f|t|t', r)
finally:
    sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-m', 'immediate', 'stop'); shutil.rmtree(D, ignore_errors=True)
print(f'SUMMARY {sum(results)}/{len(results)} passed'); sys.exit(0 if all(results) and results else 1)
