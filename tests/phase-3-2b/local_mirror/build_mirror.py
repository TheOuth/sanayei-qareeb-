#!/usr/bin/env python3
"""Builds a DISPOSABLE LOCAL mirror of production's *privilege shape* from the archival snapshot
(db/snapshot/production). It creates stub functions (same signature/security/search_path, empty body),
empty tables/sequences with the production owners, RLS flags and ACLs, and the production default ACLs.
It never connects to production. Requires a disposable PostgreSQL reachable by the PG* env vars / args.
NOT a data or logic mirror: bodies are stubs, tables have a single dummy column."""
import json, re, subprocess, sys, os
R = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'db', 'snapshot', 'production')
PSQL = ['psql', '-h', os.environ.get('MIRROR_HOST', '/tmp'), '-p', os.environ.get('MIRROR_PORT', '54329'), '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-d', os.environ.get('MIRROR_DB', 'mirror')]
if os.environ.get('MIRROR_HOST', '/tmp').endswith('supabase.co') or 'pwqtvixjkpvyajqmfqpa' in ' '.join(PSQL):
    sys.exit('refusing: target looks like production')
man = json.load(open(f'{R}/00_metadata/functions_manifest.json'))
tabs = json.load(open(f'{R}/02_tables/tables.json'))
racl = {}
for l in open(f'{R}/07_permissions/relation_acls.txt'):
    if l.startswith('--') or not l.strip(): continue
    n, k, a = l.rstrip('\n').split('\t')
    racl[n] = a[4:]
def pg16(acl):  # PG16 has no MAINTAIN ('m'); production (PG17) does. Strip it for the local mirror only.
    return re.sub(r'=([a-zA-Z*]+)/', lambda m: '=' + m.group(1).replace('m', '') + '/', acl)
def role(n, attrs): return f"do $$ begin if not exists (select 1 from pg_roles where rolname='{n}') then create role {n} {attrs}; end if; end $$;"
sql = [role('anon', 'nologin'), role('authenticated', 'nologin'), role('service_role', 'nologin bypassrls'), role('authenticator', 'noinherit login'),
       "grant usage on schema public to postgres, anon, authenticated, service_role;", "revoke create on schema public from public;"]
for t in tabs:
    if t['kind'] == 'S': sql.append(f'create sequence public."{t["name"]}";')
    else: sql.append(f'create table public."{t["name"]}"(id int);')
for t in tabs:
    if t['kind'] != 'S' and t['rls']: sql.append(f'alter table public."{t["name"]}" enable row level security;')
for f in man:
    ret = f['ret']
    body = 'begin return null; end' if ret not in ('void',) else 'begin return; end'
    sec = ' security definer' if f['sec'] else ''
    cfg = ''.join(f" set {c.split('=',1)[0]} = {c.split('=',1)[1]}" for c in (f['cfg'] or []))
    sql.append(f'create function public."{f["n"]}"({f["args"]}) returns {ret} language plpgsql{sec}{cfg} as $b$ {body} $b$;')
# exact ACLs from the snapshot (direct catalog update: allowed because this is a disposable local database)
for f in man:
    sql.append(f"update pg_proc set proacl = '{f['acl']}'::aclitem[] where pronamespace='public'::regnamespace and proname = '{f['n']}';  -- no overloads exist in production")
for n, a in racl.items():
    sql.append(f"update pg_class set relacl = '{pg16(a)}'::aclitem[] where relnamespace='public'::regnamespace and relname = '{n}';")
# default ACLs exactly as production for role postgres / supabase_admin in schema public
sql += ["alter default privileges for role postgres in schema public grant select,insert,update,delete,truncate,references,trigger on tables to postgres, anon, authenticated, service_role;",
        "alter default privileges for role postgres in schema public grant all on sequences to postgres, anon, authenticated, service_role;",
        "alter default privileges for role postgres in schema public grant execute on functions to postgres, anon, authenticated, service_role;"]
subprocess.run(PSQL, input='\n'.join(sql), text=True, check=True)
print('mirror built:', len(man), 'functions,', len(tabs), 'relations')
