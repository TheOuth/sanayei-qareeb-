#!/usr/bin/env python3
"""dump_review.py (Phase 3.2-E) — FILE-ONLY reviewer for an owner-supplied pg_dump plain-text schema export.
Never connects to anything, never executes SQL, never modifies the input, never prints secret values (only pattern name + line).
Usage: dump_review.py DUMP.sql [--snapshot db/snapshot/production] [--out REPORT_DIR]
Exit: 0 = no blocking finding (still needs HUMAN review), 1 = blocking findings, 2 = usage/IO error.
Reuses SECRET_PATTERNS / URL_RE from ../phase-3-2d/sanitize_schema.py."""
import hashlib, json, os, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'phase-3-2d'))
import sanitize_schema as S  # noqa: E402

PROD_REF = 'pwqtvixj' + 'kpvyajqmfqpa'
BLOCK = 'BLOCKING'; REVIEW = 'REVIEW'


def split_statements(text):
    """Split on ';' outside quotes, dollar quotes, comments. Returns list of (start_line, stmt). Raises ValueError if unterminated."""
    out, i, n, buf, line, start = [], 0, len(text), [], 1, 1
    while i < n:
        c = text[i]
        if c == '-' and text.startswith('--', i):
            j = text.find('\n', i); j = n if j < 0 else j
            if not ''.join(buf).strip(): start = line + 1
            i = j; continue
        if c == "'":
            j = i + 1
            while j < n:
                if text[j] == "'" and text[j + 1:j + 2] == "'": j += 2; continue
                if text[j] == "'": break
                j += 1
            else: raise ValueError(f'unterminated string at line {line}')
            seg = text[i:j + 1]; buf.append(seg); line += seg.count('\n'); i = j + 1; continue
        if c == '$':
            m = re.match(r'\$([A-Za-z_]\w*)?\$', text[i:])
            if m:
                tag = m.group(0); j = text.find(tag, i + len(tag))
                if j < 0: raise ValueError(f'unterminated dollar quote at line {line}')
                seg = text[i:j + len(tag)]; buf.append(seg); line += seg.count('\n'); i = j + len(tag); continue
        if c == ';':
            s = ''.join(buf).strip()
            if s: out.append((start, s))
            buf = []; i += 1; start = line; continue
        if c == '\n':
            line += 1
            if not ''.join(buf).strip(): start = line
        buf.append(c); i += 1
    if ''.join(buf).strip(): raise ValueError('final statement is not terminated by ;')
    return out


def classify(st):
    u = re.sub(r'\s+', ' ', st[:200]).upper()
    for pat, cat in [(r'^SET ', 'SET'), (r'^SELECT PG_CATALOG\.SET_CONFIG', 'SET_CONFIG'), (r'^COPY ', 'COPY_DATA'), (r'^INSERT ', 'INSERT_DATA'),
                     (r'^CREATE EXTENSION', 'CREATE_EXTENSION'), (r'^CREATE (OR REPLACE )?FUNCTION', 'CREATE_FUNCTION'), (r'^CREATE (OR REPLACE )?PROCEDURE', 'CREATE_FUNCTION'),
                     (r'^CREATE (OR REPLACE )?TRIGGER', 'CREATE_TRIGGER'), (r'^CREATE (UNIQUE )?INDEX', 'CREATE_INDEX'), (r'^CREATE TABLE', 'CREATE_TABLE'),
                     (r'^CREATE SEQUENCE', 'CREATE_SEQUENCE'), (r'^CREATE SCHEMA', 'CREATE_SCHEMA'), (r'^CREATE (OR REPLACE )?VIEW', 'CREATE_VIEW'),
                     (r'^CREATE POLICY', 'CREATE_POLICY'), (r'^CREATE (TYPE|DOMAIN)', 'CREATE_TYPE'), (r'^ALTER TABLE .* ENABLE ROW LEVEL SECURITY', 'ENABLE_RLS'),
                     (r'^ALTER TABLE .* FORCE ROW LEVEL SECURITY', 'FORCE_RLS'), (r'^ALTER TABLE .* ADD CONSTRAINT', 'ADD_CONSTRAINT'), (r'^ALTER TABLE .* OWNER TO', 'OWNER'),
                     (r'^ALTER (FUNCTION|SEQUENCE|SCHEMA|TYPE|VIEW|PROCEDURE) .* OWNER TO', 'OWNER'), (r'^ALTER SEQUENCE .* OWNED BY', 'SEQ_OWNED_BY'),
                     (r'^ALTER TABLE .* ALTER COLUMN', 'ALTER_COLUMN'), (r'^ALTER DEFAULT PRIVILEGES', 'DEFAULT_PRIVILEGES'), (r'^GRANT ', 'GRANT'), (r'^REVOKE ', 'REVOKE'),
                     (r'^COMMENT ON', 'COMMENT'), (r'^DROP ', 'DROP'), (r'^TRUNCATE', 'TRUNCATE'), (r'^DELETE', 'DELETE'), (r'^UPDATE', 'UPDATE'),
                     (r'^(CREATE|ALTER|DROP) (ROLE|USER|DATABASE|SERVER|FOREIGN|PUBLICATION|SUBSCRIPTION|EVENT TRIGGER)', 'SERVER_LEVEL'),
                     (r'^SELECT ', 'SELECT_OTHER'), (r'^ALTER ', 'ALTER_OTHER'), (r'^CREATE ', 'CREATE_OTHER')]:
        if re.match(pat, u): return cat
    return 'UNKNOWN'


SEV = {'COPY_DATA': BLOCK, 'INSERT_DATA': BLOCK, 'DROP': BLOCK, 'TRUNCATE': BLOCK, 'DELETE': BLOCK, 'UPDATE': BLOCK, 'SERVER_LEVEL': BLOCK, 'UNKNOWN': BLOCK,
       'SELECT_OTHER': REVIEW, 'CREATE_EXTENSION': REVIEW, 'OWNER': REVIEW, 'GRANT': REVIEW, 'REVOKE': REVIEW, 'DEFAULT_PRIVILEGES': REVIEW, 'ALTER_OTHER': REVIEW,
       'CREATE_OTHER': REVIEW, 'CREATE_POLICY': REVIEW, 'CREATE_SCHEMA': REVIEW, 'CREATE_VIEW': REVIEW, 'CREATE_TYPE': REVIEW}
SAFE_SELECT = re.compile(r"^SELECT PG_CATALOG\.SET_CONFIG\('SEARCH_PATH', '', FALSE\)$", re.I)


def inventory(stmts):
    inv = {k: set() for k in ('tables', 'columns', 'functions', 'triggers', 'indexes', 'constraints', 'sequences', 'extensions', 'rls_tables', 'policies')}
    fbody = {}
    for _, s in stmts:
        c = classify(s)
        if c == 'CREATE_TABLE':
            m = re.match(r'CREATE TABLE (?:IF NOT EXISTS )?(?:public\.)?"?(\w+)"?\s*\((.*)\)\s*(?:WITH.*|PARTITION.*)?$', s, re.I | re.S)
            if m:
                t = m.group(1); inv['tables'].add(t)
                for part in re.split(r',\s*\n', m.group(2)):
                    p = part.strip()
                    if p and not re.match(r'(CONSTRAINT|PRIMARY|UNIQUE|FOREIGN|CHECK)\b', p, re.I):
                        inv['columns'].add(f'{t}.{p.split()[0].strip(chr(34))}')
        elif c == 'CREATE_FUNCTION':
            m = re.match(r'CREATE (?:OR REPLACE )?(?:FUNCTION|PROCEDURE) (?:public\.)?"?(\w+)"?\s*\((.*?)\)\s*(?:RETURNS|AS|LANGUAGE|SECURITY|SET|$)', s, re.I | re.S)
            if m:
                key = m.group(1); inv['functions'].add(key)
                b = re.search(r'(\$[A-Za-z_]*\$)(.*)\1', s, re.S)
                if b: fbody.setdefault(key, []).append(re.sub(r'\s+', ' ', b.group(2)).strip())
        elif c == 'CREATE_TRIGGER':
            m = re.match(r'CREATE (?:OR REPLACE )?TRIGGER "?(\w+)"? .* ON (?:public\.)?"?(\w+)"?', s, re.I | re.S)
            if m: inv['triggers'].add(f'{m.group(2)}.{m.group(1)}')
        elif c == 'CREATE_INDEX':
            m = re.match(r'CREATE (?:UNIQUE )?INDEX "?(\w+)"?', s, re.I)
            if m: inv['indexes'].add(m.group(1))
        elif c == 'ADD_CONSTRAINT':
            m = re.match(r'ALTER TABLE (?:ONLY )?(?:public\.)?"?(\w+)"? ADD CONSTRAINT "?(\w+)"?', s, re.I)
            if m: inv['constraints'].add(f'{m.group(1)}.{m.group(2)}')
        elif c == 'CREATE_TABLE' or c == 'CREATE_SEQUENCE':
            pass
        if c == 'CREATE_SEQUENCE':
            m = re.match(r'CREATE SEQUENCE (?:public\.)?"?(\w+)"?', s, re.I)
            if m: inv['sequences'].add(m.group(1))
        elif c == 'CREATE_EXTENSION':
            m = re.match(r'CREATE EXTENSION (?:IF NOT EXISTS )?"?([\w-]+)"?', s, re.I)
            if m: inv['extensions'].add(m.group(1))
        elif c == 'ENABLE_RLS':
            m = re.match(r'ALTER TABLE (?:ONLY )?(?:public\.)?"?(\w+)"?', s, re.I)
            if m: inv['rls_tables'].add(m.group(1))
        elif c == 'CREATE_POLICY':
            m = re.match(r'CREATE POLICY "?([^"\s]+)"? ON (?:public\.)?"?(\w+)"?', s, re.I)
            if m: inv['policies'].add(f'{m.group(2)}.{m.group(1)}')
    return inv, fbody


def load_snapshot(root):
    r = pathlib.Path(root)
    snap = {}
    man = json.load(open(r / '00_metadata/functions_manifest.json'))
    snap['functions'] = {m['n'] for m in man}
    snap['fbody'] = {}
    for m in man:
        txt = open(r / '04_functions' / m['file'], encoding='utf-8').read()
        b = re.search(r'(\$[A-Za-z_]*\$)(.*)\1', txt, re.S)
        snap['fbody'][m['n']] = re.sub(r'\s+', ' ', b.group(2)).strip() if b else None
    tabs = json.load(open(r / '02_tables/tables.json'))
    snap['tables'] = set(); snap['columns'] = set(); snap['rls_tables'] = set(); snap['sequences'] = set()
    for t in tabs:
        name = t.get('name')
        if not name: continue
        if t.get('kind') == 'S':
            snap['sequences'].add(name); continue
        snap['tables'].add(name)
        if t.get('rls'): snap['rls_tables'].add(name)
        for c in t.get('cols', []): snap['columns'].add(f"{name}.{c['n']}")
    snap['indexes'] = set(re.findall(r'^CREATE (?:UNIQUE )?INDEX (\w+)', open(r / '03_constraints_indexes/indexes.txt').read(), re.M))
    snap['constraints'] = {f'{a}.{b}' for a, b in re.findall(r'^(\w+)\t(\w+)\t', open(r / '03_constraints_indexes/constraints.txt').read(), re.M) if not a.startswith('--')}
    snap['triggers'] = set(re.findall(r'^-- (\w+\.\w+) enabled=', open(next((r / '05_triggers').glob('*'))).read(), re.M))
    snap['extensions'] = {l.split()[0] for l in open(r / '01_extensions/extensions.txt') if l.strip() and not l.startswith('--')}
    return snap


def review(path, snapshot=None):
    raw = open(path, 'rb').read()
    try: text = raw.decode('utf-8')
    except UnicodeDecodeError: return {'fatal': 'file is not valid UTF-8'}
    res = {'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw), 'findings': [], 'categories': {}}
    try: stmts = split_statements(text)
    except ValueError as e: return {**res, 'fatal': f'cannot parse safely: {e}'}
    for ln, s in stmts:
        c = classify(s)
        if c == 'SELECT_OTHER' and SAFE_SELECT.match(re.sub(r'\s+', ' ', s)): c = 'SET_CONFIG'
        res['categories'][c] = res['categories'].get(c, 0) + 1
        sev = SEV.get(c)
        if sev: res['findings'].append({'severity': sev, 'line': ln, 'category': c, 'statement_head': re.sub(r'\s+', ' ', s[:90])})
    for lineno, line in enumerate(text.split('\n'), 1):
        if PROD_REF in line.lower(): res['findings'].append({'severity': REVIEW, 'line': lineno, 'category': 'PRODUCTION_REF', 'statement_head': '(production project reference present)'})
        for m in S.URL_RE.finditer(line):
            res['findings'].append({'severity': REVIEW, 'line': lineno, 'category': 'URL_HOST', 'statement_head': m.group(1)})
        for name, rx in S.SECRET_PATTERNS:
            if rx.search(line): res['findings'].append({'severity': BLOCK, 'line': lineno, 'category': 'SECRET_PATTERN', 'statement_head': name + ' (value not shown)'})
    inv, fbody = inventory(stmts)
    res['inventory_counts'] = {k: len(v) for k, v in inv.items()}
    if snapshot:
        snap = load_snapshot(snapshot); cmp = {}
        for k in ('tables', 'columns', 'functions', 'triggers', 'indexes', 'constraints', 'sequences', 'extensions', 'rls_tables'):
            cmp[k] = {'snapshot': len(snap[k]), 'dump': len(inv[k]), 'missing_in_dump': sorted(snap[k] - inv[k]), 'extra_in_dump': sorted(inv[k] - snap[k])}
        cmp['function_body_mismatch'] = sorted(n for n in snap['functions'] & inv['functions'] if snap['fbody'].get(n) not in fbody.get(n, []))
        res['comparison'] = cmp
    return res


def render(res):
    if 'fatal' in res: return f'FATAL: {res["fatal"]}', True
    L = [f'sha256 {res["sha256"]}  bytes {res["bytes"]}', 'statement categories: ' + ', '.join(f'{k}={v}' for k, v in sorted(res['categories'].items()))]
    L.append('inventory: ' + ', '.join(f'{k}={v}' for k, v in res['inventory_counts'].items()))
    for f in res['findings']: L.append(f'{f["severity"]:8} line {f["line"]:>6} {f["category"]}: {f["statement_head"]}')
    bad = any(f['severity'] == BLOCK for f in res['findings'])
    if 'comparison' in res:
        for k, v in res['comparison'].items():
            if k == 'function_body_mismatch': L.append(f'function bodies differing from snapshot: {len(v)} {v[:20]}'); bad = bad or bool(v)
            else:
                L.append(f'{k}: snapshot={v["snapshot"]} dump={v["dump"]} missing={len(v["missing_in_dump"])} extra={len(v["extra_in_dump"])}')
                for x in v['missing_in_dump'][:30]: L.append(f'   MISSING {x}')
                for x in v['extra_in_dump'][:30]: L.append(f'   EXTRA   {x}')
                bad = bad or bool(v['missing_in_dump'] or v['extra_in_dump'])
    L.append('RESULT: ' + ('BLOCKING FINDINGS OR UNEXPLAINED DIFFERENCES — do not accept' if bad else 'no blocking finding (REVIEW items and human review still required)'))
    return '\n'.join(L), bad


def main(argv):
    a = list(argv); snap = out = None
    for flag in ('--snapshot', '--out'):
        if flag in a:
            i = a.index(flag)
            if i + 1 >= len(a): print('usage error', file=sys.stderr); return 2
            v = a[i + 1]; del a[i:i + 2]
            if flag == '--snapshot': snap = v
            else: out = v
    if len(a) != 1: print(__doc__, file=sys.stderr); return 2
    try: res = review(a[0], snap)
    except OSError as e: print(f'ERROR: {e.__class__.__name__}', file=sys.stderr); return 2
    text, bad = render(res); print(text)
    if out:
        os.makedirs(out, exist_ok=True); json.dump(res, open(os.path.join(out, 'dump_review.json'), 'w'), indent=1); open(os.path.join(out, 'dump_review.txt'), 'w').write(text + '\n')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
