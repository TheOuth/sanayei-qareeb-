#!/usr/bin/env python3
"""supabase-v29.sql on a DISPOSABLE local PostgreSQL (unix socket). No production, no network."""
import glob, os, pathlib, shutil, subprocess, sys, tempfile
REPO = pathlib.Path(__file__).resolve().parents[2]
BIN = sorted(glob.glob('/usr/lib/postgresql/*/bin'))[-1]
D = pathlib.Path(tempfile.mkdtemp(prefix='v29_', dir='/var/tmp')); pre = []
if os.geteuid() == 0:
    os.chmod(D, 0o755); shutil.chown(D, 'postgres'); pre = ['runuser', '-u', 'postgres', '--']
def sh(*a): return subprocess.run(list(a), capture_output=True, text=True)
sh(*pre, f'{BIN}/initdb', '-D', str(D / 'd'), '-U', 'postgres', '--auth=trust')
sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-o', f"-c listen_addresses='' -c unix_socket_directories={D} -c port=54397 -c fsync=off", '-l', str(D / 'log'), '-w', 'start')
def psql(sql=None, f=None):
    r = subprocess.run(['psql', '-h', str(D), '-p', '54397', '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-v', 'ON_ERROR_STOP=1'] + (['-c', sql] if sql is not None else ['-f', str(f)]), capture_output=True, text=True)
    if r.returncode: raise RuntimeError(r.stderr.strip())
    return r.stdout.strip()
res = []
def ok(n, c): res.append(c); print(('PASS ' if c else 'FAIL ') + n)
try:
    psql("""create extension pgcrypto;
    create table accounts(id uuid primary key default gen_random_uuid(), phone text unique, password_hash text);
    create table providers(id uuid primary key default gen_random_uuid(), token text default 'tk', password_hash text, email text, email_verified boolean default false,
      locked_until timestamptz, login_fails int default 0, account_id uuid references accounts(id));
    create table requests(id serial primary key, client_account_id uuid);
    create table client_devices(id serial primary key, account_id uuid);
    create table delete_codes(provider_id uuid primary key, code_hash text, expires_at timestamptz, attempts int default 0);
    insert into accounts(id,phone,password_hash) values ('11111111-1111-1111-1111-111111111111','+249900000001',crypt('pw1234','x' || '' ) ) on conflict do nothing;""" .replace("crypt('pw1234','x' || '' )", "crypt('pw1234', gen_salt('bf'))"))
    psql("insert into providers(id,token,password_hash,account_id) select '22222222-2222-2222-2222-222222222222','tk',password_hash,id from accounts; insert into requests(client_account_id) values ('11111111-1111-1111-1111-111111111111'); insert into client_devices(account_id) values ('11111111-1111-1111-1111-111111111111')")
    psql(f=REPO / 'supabase-v29.sql'); psql(f=REPO / 'supabase-v29.sql')
    q = lambda s: psql(s)
    r = q("select delete_account('22222222-2222-2222-2222-222222222222','tk','wrong')"); ok('wrong password deletes nothing', 'wrong_password' in r and q("select count(*) from providers")=='1' and q("select count(*) from accounts")=='1')
    r = q("select delete_account('22222222-2222-2222-2222-222222222222','tk','pw1234')"); ok('correct password: ok=true', '"ok": true' in r)
    ok('provider deleted', q("select count(*) from providers")=='0')
    ok('linked account deleted (login with same data would now fail)', q("select count(*) from accounts")=='0')
    ok('client devices removed', q("select count(*) from client_devices")=='0')
    ok('requests kept, unlinked from the account', q("select count(*) from requests where client_account_id is null")=='1')
    # provider without a linked account still deletes
    psql("insert into providers(id,token,password_hash) values ('33333333-3333-3333-3333-333333333333','tk',crypt('pw1234',gen_salt('bf')))")
    ok('provider without account still deletable', '"ok": true' in q("select delete_account('33333333-3333-3333-3333-333333333333','tk','pw1234')"))
finally:
    sh(*pre, f'{BIN}/pg_ctl', '-D', str(D / 'd'), '-m', 'immediate', 'stop'); shutil.rmtree(D, ignore_errors=True)
print(f'SUMMARY {sum(res)}/{len(res)} passed'); sys.exit(0 if res and all(res) else 1)
