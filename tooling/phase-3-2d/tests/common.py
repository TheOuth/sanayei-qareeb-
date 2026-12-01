"""Shared helpers for the Phase 3.2-D tests. Files and a disposable local PostgreSQL only: no network, no production."""
import hashlib, json, os, pathlib, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
TOOLS = HERE.parent
REPO = TOOLS.parent.parent
PROD_REF = 'pwqtvixj' + 'kpvyajqmfqpa'      # public project reference (appears in the shipped app); not a secret
DEV_REF = 'devtestabcdefghij123'            # synthetic 20-char dev reference used only by tests


def run(script, *args, cwd=None):
    p = subprocess.run([sys.executable, '-I', str(TOOLS / script), *map(str, args)], capture_output=True, text=True, cwd=cwd or tempfile.gettempdir(), timeout=300)
    return p.returncode, p.stdout, p.stderr


def func_entry(name, args='', body='select 1', **kw):
    d = f"CREATE OR REPLACE FUNCTION public.{name}({args})\n RETURNS integer\n LANGUAGE sql\nAS $function$\n  {body}\n$function$\n"
    e = {'k': f'func:public.{name}({args})', 'kind': 'f', 'owner': 'postgres', 'secdef': True, 'volatility': 'v', 'strict': False,
         'parallel': 'u', 'language': 'sql', 'returns': 'integer', 'config': '{search_path=public}', 'def': d,
         'md5': hashlib.md5(d.encode()).hexdigest(), 'len': len(d), 'anon': False, 'authenticated': False, 'service_role': True,
         'public': False, 'acl': 'postgres:EXECUTE,service_role:EXECUTE'}
    e.update(kw)
    if 'def' in kw:
        e['md5'] = hashlib.md5(e['def'].encode()).hexdigest(); e['len'] = len(e['def'])
    return e


def base_capture(funcs=None):
    cap = [
        {'k': 'meta:server', 'major': 17, 'version': 'PostgreSQL 17.12 (synthetic)'},
        {'k': 'ext:pgcrypto', 'version': '1.3', 'schema': 'extensions'},
        {'k': 'rel:public.t1', 'kind': 'r', 'owner': 'postgres', 'rls': True, 'force_rls': False, 'persistence': 'p', 'reloptions': '', 'acl': 'postgres:SELECT'},
        {'k': 'col:public.t1.id', 'pos': 1, 'type': 'uuid', 'notnull': True, 'default': 'gen_random_uuid()', 'generated': '', 'identity': '', 'collation': '', 'acl': ''},
        {'k': 'col:public.t1.name', 'pos': 2, 'type': 'text', 'notnull': False, 'default': '', 'generated': '', 'identity': '', 'collation': '', 'acl': ''},
        {'k': 'con:public.t1.t1_pkey', 'type': 'p', 'def': 'PRIMARY KEY (id)', 'validated': True, 'deferrable': False, 'deferred': False},
        {'k': 'idx:public.t1_pkey', 'table': 't1', 'def': 'CREATE UNIQUE INDEX t1_pkey ON public.t1 USING btree (id)', 'valid': True, 'primary': True, 'unique': True},
        {'k': 'defacl:postgres:public:r', 'acl': 'postgres:SELECT'},
    ]
    for f in (funcs if funcs is not None else [func_entry('f_one'), func_entry('f_two', 'p text', 'select 2')]):
        cap.append(f)
    return cap


def write_json(path, obj):
    pathlib.Path(path).write_text(json.dumps(obj), encoding='utf-8')
    return str(path)


# ---------------------------------------------------------------- disposable local PostgreSQL (unix socket only, no TCP, no network)
import glob, shutil, time


class TempPG:
    """Starts a throw-away cluster on a unix socket in /var/tmp (listen_addresses=''), removed on stop(). Returns None from start() if impossible."""
    def __init__(self):
        self.dir = None; self.bin = None

    @staticmethod
    def find_bin():
        c = sorted(glob.glob('/usr/lib/postgresql/*/bin/initdb'))
        return str(pathlib.Path(c[-1]).parent) if c else None

    def start(self):
        self.bin = self.find_bin()
        if not self.bin or not shutil.which('psql'):
            return False
        try:
            self.dir = pathlib.Path(tempfile.mkdtemp(prefix='p32d_', dir='/var/tmp'))
            pre = []
            if os.geteuid() == 0:
                os.chmod(self.dir, 0o755); shutil.chown(self.dir, 'postgres'); pre = ['runuser', '-u', 'postgres', '--']
            self.pre = pre
            r = subprocess.run(pre + [f'{self.bin}/initdb', '-D', str(self.dir / 'data'), '-U', 'postgres', '--auth=trust'], capture_output=True, text=True)
            if r.returncode: return False
            opts = f"-c listen_addresses='' -c unix_socket_directories={self.dir} -c port=54399 -c fsync=off"
            r = subprocess.run(pre + [f'{self.bin}/pg_ctl', '-D', str(self.dir / 'data'), '-o', opts, '-l', str(self.dir / 'log'), '-w', 'start'], capture_output=True, text=True)
            return r.returncode == 0
        except Exception:
            return False

    def stop(self):
        if self.dir:
            subprocess.run(self.pre + [f'{self.bin}/pg_ctl', '-D', str(self.dir / 'data'), '-m', 'immediate', 'stop'], capture_output=True)
            shutil.rmtree(self.dir, ignore_errors=True)

    def psql(self, db, sql=None, file=None, readonly=False, tuples=True, check=True):
        cmd = ['psql', '-h', str(self.dir), '-p', '54399', '-U', 'postgres', '-d', db, '-v', 'ON_ERROR_STOP=1', '-X']
        if tuples: cmd += ['-At', '-F', '|']
        if readonly: cmd += ['-c', 'set default_transaction_read_only=on']
        cmd += ['-c', sql] if sql is not None else ['-f', str(file)]
        # psql runs as the current user against the socket; stdout of -c/-f is combined by psql
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        if check and p.returncode: raise RuntimeError(p.stderr)
        return p

    def newdb(self, name):
        self.psql('postgres', f'create database {name}', tuples=False)
