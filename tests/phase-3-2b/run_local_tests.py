#!/usr/bin/env python3
"""Runs the stage apply/rollback/default-ACL validation against the DISPOSABLE LOCAL MIRROR only.
Refuses any non-local target. Results are printed as JSON lines and a summary."""
import json, os, subprocess, sys, tempfile
H = os.path.dirname(os.path.abspath(__file__))
HOST, PORT = os.environ.get('MIRROR_HOST', '/tmp'), os.environ.get('MIRROR_PORT', '54329')
if not HOST.startswith('/') and HOST not in ('localhost', '127.0.0.1'): sys.exit('refusing: non-local host')
PS = ['psql', '-h', HOST, '-p', PORT, '-U', 'postgres', '-d', 'mirror', '-v', 'ON_ERROR_STOP=1', '-Atq']
def sql(q=None, f=None):
    r = subprocess.run(PS + (['-f', f] if f else ['-c', q]), capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()
tmp = tempfile.mkdtemp(prefix='privcap_')
def cap(name):
    p = f'{tmp}/{name}.json'; rc, o, e = sql(f=f'{H}/privilege/capture.sql'); open(p, 'w').write(o); assert rc == 0, e; return p
def pdiff(a, b, exp=None, scope=None):
    cmd = [sys.executable, '-I', f'{H}/privilege/privilege_diff.py', a, b, '--ignore-maintain'] + (['--expected', exp] if exp else []) + (['--scope', scope] if scope else [])
    r = subprocess.run(cmd, capture_output=True, text=True); return r.returncode == 0, (r.stdout + r.stderr).strip().splitlines()[-1] if (r.stdout + r.stderr).strip() else ''
res = []
def rec(name, ok, detail=''): res.append((name, ok, detail)); print(('PASS ' if ok else 'FAIL ') + name + (' — ' + detail if detail else ''))
def run_file(p): rc, o, e = sql(f=p); return rc == 0, e
stages = sorted(f[:-10] for f in os.listdir(f'{H}/stages') if f.endswith('.apply.sql'))
fn_stages = [s for s in stages if not s.startswith('5_')]
C0 = cap('C0')
for s in fn_stages:
    ok, e = run_file(f'{H}/stages/{s}.apply.sql'); rec(f'{s}: apply runs', ok, e)
    Ca = cap(f'{s}.after'); ok, d = pdiff(C0, Ca, f'{H}/stages/{s}.expected.json'); rec(f'{s}: only intended privileges changed', ok, d)
    ok, e = run_file(f'{H}/stages/{s}.rollback.sql'); rec(f'{s}: rollback runs', ok, e)
    Cr = cap(f'{s}.rb'); ok, d = pdiff(C0, Cr); rec(f'{s}: rollback restores exact original state (no extra privileges)', ok, d)
# functional checks with real roles for one function stage and one table stage
run_file(f'{H}/stages/1a_trigger_rate_limiters.apply.sql')
rc, o, e = sql("set role anon; select public.client_ip();")  # helper not yet revoked (stage 2 not applied) -> allowed
rec('role anon can still execute a function NOT in the applied stage (client_ip)', rc == 0, e.splitlines()[-1] if e else '')
rc, o, e = sql("set role anon; select 1 from pg_proc where false; select has_function_privilege('anon','public.trg_rate_requests()','execute');")
rec('role anon cannot execute stage-1a function (has_function_privilege=false)', o.splitlines()[-1] == 'f' if o else False, o)
run_file(f'{H}/stages/1a_trigger_rate_limiters.rollback.sql')
run_file(f'{H}/stages/4a_tables_secrets.apply.sql')
rc, o, e = sql("set role anon; select count(*) from public.accounts;")
rec('role anon gets permission denied on accounts after stage 4a', rc != 0 and 'permission denied' in e, e.splitlines()[-1] if e else o)
rc, o, e = sql("set role anon; select count(*) from public.services;")
rec('unrelated table behaves as before (services: permission denied already in production)', rc != 0 and 'permission denied' in e)
run_file(f'{H}/stages/4a_tables_secrets.rollback.sql')
rc, o, e = sql("set role anon; select count(*) from public.accounts;")
rec('after rollback anon reads accounts again with RLS deny-all (0 rows), as in production', rc == 0 and o == '0', e or o)
# cumulative apply then reverse rollback
for s in fn_stages: assert run_file(f'{H}/stages/{s}.apply.sql')[0]
Cc = cap('cumulative'); ok, d = pdiff(C0, Cc, scope='func,rel'); n_changed = json.loads(subprocess.run([sys.executable, '-I', f'{H}/privilege/privilege_diff.py', C0, Cc, '--ignore-maintain'], capture_output=True, text=True).stdout.rsplit('IDENTICAL', 1)[0].rsplit('DIFFERENT', 1)[0])['changes']
exp_all = {'changes': {}, 'added': [], 'removed': []}
for s in fn_stages: exp_all['changes'].update(json.load(open(f'{H}/stages/{s}.expected.json'))['changes'])
json.dump(exp_all, open(f'{tmp}/exp_all.json', 'w')); ok, d = pdiff(C0, Cc, f'{tmp}/exp_all.json'); rec(f'all stages 1-4 applied cumulatively: exactly {len(exp_all["changes"])} objects changed, nothing else', ok, d)
for s in reversed(fn_stages): assert run_file(f'{H}/stages/{s}.rollback.sql')[0]
Cb = cap('cumulative.rb'); ok, d = pdiff(C0, Cb); rec('cumulative reverse rollback restores exact original state', ok, d)
# stage 5 default ACL
run_file(f'{H}/stages/5_default_acl.apply.sql')
C5 = cap('C5')
b = {x['k']: x for x in json.load(open(C0))}
exp5 = {'changes': {k: {'acl': [b[k]['acl'], ','.join(e for e in b[k]['acl'].split(',') if not e.startswith(('anon:', 'authenticated:')))]} for k in ('defacl:postgres:public:r', 'defacl:postgres:public:S', 'defacl:postgres:public:f')}, 'added': ['defacl:postgres:*:f'], 'removed': []}
json.dump(exp5, open(f'{tmp}/exp5.json', 'w'))
ok, d = pdiff(C0, C5, f'{tmp}/exp5.json'); rec('stage 5 apply: only the 3 public default-ACL rows changed (+1 global function row), nothing else', ok, d)
rc, o, e = sql("""begin; create function public.zz_f() returns int language sql as 'select 1'; create table public.zz_t(id int); create sequence public.zz_s;
select 'fn_anon='||has_function_privilege('anon','public.zz_f()','execute')||' fn_auth='||has_function_privilege('authenticated','public.zz_f()','execute')||' fn_service='||has_function_privilege('service_role','public.zz_f()','execute');
select 'tab_anon='||has_table_privilege('anon','public.zz_t','select')||' tab_service='||has_table_privilege('service_role','public.zz_t','select');
select 'seq_anon='||has_sequence_privilege('anon','public.zz_s','usage');
grant execute on function public.zz_f() to anon, authenticated;
select 'after_explicit_grant_fn_anon='||has_function_privilege('anon','public.zz_f()','execute');
rollback;""")
lines = o.splitlines()
rec('new function: no EXECUTE for anon/authenticated/PUBLIC, service_role keeps it', 'fn_anon=false fn_auth=false fn_service=true' in lines, lines[0] if lines else e)
rec('new table: no anon grants, service_role keeps grants', 'tab_anon=false tab_service=true' in lines)
rec('new sequence: no anon USAGE', 'seq_anon=false' in lines)
rec('explicit GRANT EXECUTE in a migration still works', 'after_explicit_grant_fn_anon=true' in lines)
ok, e = run_file(f'{H}/stages/5_default_acl.rollback.sql'); rec('stage 5 rollback runs', ok, e)
C5r = cap('C5r'); ok, d = pdiff(C0, C5r, scope='defacl,func,rel,schema'); rec('stage 5 rollback restores exact default-ACL state', ok, d)
# negative controls: the harness must catch mistakes
run_file(f'{H}/stages/1a_trigger_rate_limiters.apply.sql'); sql("revoke execute on function public.get_provider(p_id uuid, p_lat double precision, p_lng double precision) from anon;")
Cn = cap('neg1'); ok, d = pdiff(C0, Cn, f'{H}/stages/1a_trigger_rate_limiters.expected.json'); rec('NEGATIVE: an extra unrelated revoke is detected', not ok, d)
sql("grant execute on function public.get_provider(p_id uuid, p_lat double precision, p_lng double precision) to anon;")
run_file(f'{H}/stages/1a_trigger_rate_limiters.rollback.sql'); sql("grant execute on function public.admin_check(p_code text) to public;")
Cn2 = cap('neg2'); ok, d = pdiff(C0, Cn2); rec('NEGATIVE: a rollback that adds an extra privilege is detected', not ok, d)
sql("revoke execute on function public.admin_check(p_code text) from public;")
Cf = cap('final'); ok, d = pdiff(C0, Cf); rec('mirror returned to its original state after the tests', ok, d)
print(json.dumps({'passed': sum(1 for r in res if r[1]), 'failed': sum(1 for r in res if not r[1]), 'total': len(res)}))
sys.exit(0 if all(r[1] for r in res) else 1)
