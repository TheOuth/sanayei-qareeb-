#!/usr/bin/env python3
"""sanitize_schema.py — FAIL-CLOSED sanitizer for schema/seed text files (Phase 3.2-D).

Works on FILES ONLY. It never connects to a database, never makes a network request, never executes SQL (it only imports the
standard library modules os, re, sys, json, hashlib, argparse, shutil, tempfile, pathlib — no sockets, no subprocess).

Usage:
  sanitize_schema.py --input PATH [PATH ...] --out DIR --dev-ref DEVREF --prod-ref PRODREF [--prod-ref ...]
                     [--mode schema|seed] [--allow-host HOST ...] [--force]
Behaviour:
  * Replaces every production project reference with the supplied development reference (in code/strings) or with
    PRODUCTION_REF_REDACTED (inside SQL comments), and writes sanitized COPIES to --out (never in place).
  * REJECTS (exit 1, nothing written except the report) if anything dangerous remains or cannot be recognised safely:
    unknown Supabase project references, URLs whose host is not the dev host or --allow-host, secret-like content,
    unverifiable network calls, dynamic URL construction, psql meta-commands, destructive/role/FDW/cron statements,
    data statements in schema mode, unsafe seed content in seed mode, unterminated quotes/dollar-quotes, undecodable files.
  * Writes sanitization_report.txt/.json (every transformation + every rejection, WITHOUT secret values) and
    sanitization_rules.json (documented substitutions for structure_diff.py --sanitized).
Exit codes: 0 sanitized; 1 rejected (unsafe); 2 usage / IO error.
"""
import argparse, hashlib, json, os, re, shutil, sys
from pathlib import Path

REDACT = 'PRODUCTION_REF_REDACTED'
REF_RE = re.compile(r'^[a-z0-9]{20}$')
URL_RE = re.compile(r'https?://([^/\s\'"\\)<>,;]+)', re.I)
SUPA_HOST_RE = re.compile(r'(?<![A-Za-z0-9-])((?:[A-Za-z0-9-]+\.)*[A-Za-z0-9-]+\.supabase\.(?:co|in|net|com))', re.I)
EMAIL_RE = re.compile(r'[A-Za-z0-9._%+\-]+@([A-Za-z0-9.\-]+\.[A-Za-z]{2,})')
SECRET_PATTERNS = [
    ('jwt-like token', re.compile(r'eyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}')),
    ('private key block', re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY')),
    ('Brevo-style key', re.compile(r'xkeysib-[A-Za-z0-9\-]+')),
    ('Supabase secret/publishable key', re.compile(r'sb_(?:secret|publishable)_[A-Za-z0-9_\-]+')),
    ('OpenAI/Stripe-style key', re.compile(r'\bsk[-_](?:live|test|proj)?[-_]?[A-Za-z0-9]{16,}')),
    ('Bearer token', re.compile(r'Bearer\s+[A-Za-z0-9._\-]{20,}')),
    ('connection string with password', re.compile(r'postgres(?:ql)?://[^\s:@/]+:[^\s@/]+@')),
    ('credential literal', re.compile(r"(?i)\b(?:password|passwd|secret|api[_-]?key|service[_-]?role|private[_-]?key)\b\s*(?::=|=|:)\s*'[^']{8,}'")),
    ('long hex token (>=40)', re.compile(r'(?<![0-9a-fA-F])[0-9a-fA-F]{40,}(?![0-9a-fA-F])')),
    ('hex token (32) outside md5 header', re.compile(r'(?<![0-9a-fA-F])[0-9a-fA-F]{32}(?![0-9a-fA-F])')),
    ('Google service-account field', re.compile(r'"(?:client_email|private_key_id)"\s*:')),
]
MD5_HEADER_RE = re.compile(r'^\s*--\s*md5\(def\):\s*[0-9a-f]{32}\b')
SEED_TABLES = {'app_settings', 'services', 'push_cfg'}


class Unsafe(Exception):
    pass


def scan_regions(text):
    """Return (comment_ranges, code_masked, bodies, problems). code_masked keeps newlines but blanks comments, strings and dollar bodies."""
    n, i = len(text), 0
    comments, bodies, problems = [], [], []
    masked = list(text)
    def blank(a, b):
        for j in range(a, b):
            if masked[j] != '\n':
                masked[j] = ' '
    while i < n:
        c = text[i]
        if c == '-' and text.startswith('--', i):
            j = text.find('\n', i)
            j = n if j < 0 else j
            comments.append((i, j)); blank(i, j); i = j
        elif c == '/' and text.startswith('/*', i):
            depth, j = 1, i + 2
            while j < n and depth:
                if text.startswith('/*', j): depth += 1; j += 2
                elif text.startswith('*/', j): depth -= 1; j += 2
                else: j += 1
            if depth:
                problems.append(('unterminated block comment', text.count('\n', 0, i) + 1)); j = n
            comments.append((i, j)); blank(i, j); i = j
        elif c == "'":
            j = i + 1
            while j < n:
                if text[j] == "'" and text.startswith("''", j): j += 2
                elif text[j] == "'": break
                else: j += 1
            if j >= n:
                problems.append(('unterminated string literal', text.count('\n', 0, i) + 1)); j = n - 1
            blank(i + 1, j); i = j + 1
        elif c == '$':
            m = re.match(r'\$([A-Za-z_][A-Za-z0-9_]*)?\$', text[i:i + 64])
            if m:
                tag = m.group(0)
                j = text.find(tag, i + len(tag))
                if j < 0:
                    problems.append(('unterminated dollar-quoted body', text.count('\n', 0, i) + 1)); j = n - len(tag)
                bodies.append((i + len(tag), j)); blank(i + len(tag), j); i = j + len(tag)
            else:
                i += 1
        else:
            i += 1
    return comments, ''.join(masked), bodies, problems


def in_ranges(pos, ranges):
    return any(a <= pos < b for a, b in ranges)


def line_of(text, pos):
    return text.count('\n', 0, pos) + 1


def sanitize_text(rel, text, dev_ref, prod_refs, mode, allow_hosts):
    """Return (new_text, transformations, violations)."""
    V, T = [], []
    def viol(kind, line, detail=''):
        V.append({'file': rel, 'line': line, 'kind': kind, 'detail': detail})
    comments, masked, bodies, problems = scan_regions(text)
    for p, ln in problems:
        viol('cannot-parse', ln, p)
    # 1) secrets (reported by type/location only — the matched text is never stored or printed)
    for name, rx in SECRET_PATTERNS:
        for m in rx.finditer(text):
            ln = line_of(text, m.start())
            if name.startswith('hex token (32)') and MD5_HEADER_RE.match(text.splitlines()[ln - 1]):
                continue
            viol('secret-like content', ln, name + ' (value not shown)')
    # 2) production references -> replacement
    repl = []
    for pr in prod_refs:
        for m in re.finditer(re.escape(pr), text, re.I):
            repl.append((m.start(), m.end(), pr))
    repl.sort()
    out, last = [], 0
    for a, b, pr in repl:
        if a < last:
            continue
        in_c = in_ranges(a, comments)
        new = REDACT if in_c else dev_ref
        ln = line_of(text, a)
        ls = text.rfind('\n', 0, a) + 1
        le = text.find('\n', a); le = len(text) if le < 0 else le
        T.append({'file': rel, 'line': ln, 'col': a - ls + 1, 'rule': 'production-ref->' + ('redacted (in SQL comment)' if in_c else 'dev-ref'),
                  'before': text[max(ls, a - 45):min(le, b + 45)].strip(), 'after': (text[max(ls, a - 45):a] + new + text[b:min(le, b + 45)]).strip()})
        out.append(text[last:a]); out.append(new); last = b
    out.append(text[last:])
    new_text = ''.join(out)
    # 3) re-scan the transformed text with fresh regions (positions moved)
    comments2, masked2, bodies2, problems2 = scan_regions(new_text)
    # 3a) every remaining Supabase hostname / URL must be the dev environment (or explicitly allowed)
    allowed = {dev_ref + '.supabase.co', 'db.' + dev_ref + '.supabase.co'} | {h.lower() for h in allow_hosts}
    for m in SUPA_HOST_RE.finditer(new_text):
        h = m.group(1).lower()
        if h not in allowed and not h.endswith('.' + dev_ref + '.supabase.co'):
            viol('unknown Supabase host/project reference', line_of(new_text, m.start()), h)
    for m in URL_RE.finditer(new_text):
        h = m.group(1).lower().split('@')[-1].split(':')[0]
        if h not in allowed and not any(h == x or h.endswith('.' + x) for x in allowed if x == dev_ref + '.supabase.co'):
            viol('unexpected external URL host', line_of(new_text, m.start()), h)
    for pr in prod_refs:
        if re.search(re.escape(pr), new_text, re.I):
            viol('production reference still present', 0, 'internal: replacement incomplete')
    # 3b) network calls and dynamic URL construction inside bodies
    for a, b in bodies2:
        body = new_text[a:b]
        if re.search(r'\bnet\.http_(?:post|get|delete|request)\b|\bhttp_(?:post|get|put|delete|request)\s*\(', body, re.I):
            if not re.search(r"https?://", body):
                viol('unverifiable network call (no literal URL in body)', line_of(new_text, a), 'net.http_* without a literal URL')
        for m in re.finditer(r'(?im)^.*(?:supabase\.co|https?://).*$', body):
            if re.search(r'\|\||\bformat\s*\(|\bconcat(?:_ws)?\s*\(|\breplace\s*\(|\bdecode\s*\(|\bconvert_from\s*\(', m.group(0)):
                viol('dynamic URL construction cannot be verified', line_of(new_text, a + m.start()), 'URL text combined with string functions')
    # 3c) statement-level checks on code outside bodies/strings/comments
    stmt_rules = [
        (r'(?im)^\s*\\', 'psql meta-command'),
        (r'(?i)\b(?:create|alter)\s+(?:role|user)\b', 'role/user statement'),
        (r'(?i)\bcreate\s+(?:server|user\s+mapping|foreign\s+(?:data\s+wrapper|table))\b|\bdblink\b|\bpostgres_fdw\b', 'foreign server / dblink'),
        (r'(?i)\bcron\.(?:schedule|schedule_in_database|alter_job|unschedule)\s*\(', 'cron scheduling'),
        (r'(?i)\bdrop\s+(?:database|schema|table|function|trigger|role|extension|policy)\b|\btruncate\b|(?<![A-Za-z_])delete\s+from\b', 'destructive statement'),
        (r'(?i)\bcopy\b[^;]*\b(?:from|to)\b', 'COPY (data movement)'),
        (r'(?i)\balter\s+system\b|\bset\s+session\s+authorization\b|\bpg_read_file\b|\blo_import\b', 'server-level / file access'),
    ]
    for rx, label in stmt_rules:
        for m in re.finditer(rx, masked2):
            viol(label, line_of(new_text, m.start()), 'not allowed in sanitized input')
    data_rx = re.compile(r'(?i)\binsert\s+into\s+(?:public\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?|\bupdate\s+(?:public\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?\s+set\b')
    for m in data_rx.finditer(masked2):
        tbl = (m.group(1) or m.group(2)).lower()
        if mode == 'schema':
            viol('data statement in schema mode', line_of(new_text, m.start()), f'{"INSERT" if m.group(1) else "UPDATE"} {tbl}')
        elif tbl not in SEED_TABLES:
            viol('seed writes a non-seed table', line_of(new_text, m.start()), tbl)
    # 3d) seed-mode content rules
    if mode == 'seed':
        for m in EMAIL_RE.finditer(new_text):
            dom = m.group(1).lower()
            if not (dom.endswith('.invalid') or dom == 'example.test'):
                viol('real-looking e-mail address in seed', line_of(new_text, m.start()), 'domain ' + dom)
        for m in re.finditer(r'\+?\d[\d \-]{7,}\d', new_text):
            digits = re.sub(r'\D', '', m.group(0))
            if len(digits) >= 9 and '000000' not in digits:
                viol('phone-like number in seed (fake numbers must contain 000000)', line_of(new_text, m.start()), 'value not shown')
        for m in re.finditer(r"'admin_code'\s*,\s*'([^']*)'", new_text):
            if not m.group(1).startswith('DEV-ONLY-'):
                viol('admin_code in seed must start with DEV-ONLY-', line_of(new_text, m.start()), 'value not shown')
        for m in re.finditer(r"(?is)insert\s+into\s+(?:public\.)?push_cfg\b(.*?);", new_text):
            for lit in re.findall(r"'([^']*)'", m.group(1)):
                if len(lit) >= 16 and not lit.startswith('DEV-'):
                    viol('push_cfg literal must be dev-only (start with DEV-)', line_of(new_text, m.start()), 'value not shown')
    # 4) integrity: only the recorded replacements may differ from the original
    rebuilt, last = [], 0
    for a, b, pr in repl:
        if a < last: continue
        rebuilt.append(text[last:a]); rebuilt.append(REDACT if in_ranges(a, comments) else dev_ref); last = b
    rebuilt.append(text[last:])
    if ''.join(rebuilt) != new_text or new_text.count('\n') != text.count('\n'):
        viol('integrity check failed (unrecorded change)', 0, 'internal')
    return new_text, T, V


def sig_key(text):
    m = re.search(r'^--\s*Signature:\s*(.+?)\s*$', text, re.M)
    return 'func:public.' + m.group(1) if m else None


def collect(paths):
    files = []
    for p in paths:
        pp = Path(p)
        if pp.is_dir():
            files += sorted(x for x in pp.rglob('*') if x.is_file())
        elif pp.is_file():
            files.append(pp)
        else:
            raise FileNotFoundError(p)
    return files


def run(a):
    dev, prods = a.dev_ref.lower(), [p.lower() for p in a.prod_ref]
    for r in [dev] + prods:
        if not REF_RE.match(r):
            raise SystemExit_(2, f'invalid project reference format (expected 20 lowercase letters/digits): {r[:6]}...')
    if dev in prods:
        raise SystemExit_(2, 'the development reference equals a production reference')
    out = Path(a.out)
    files = collect(a.input)
    roots = [Path(p).resolve() for p in a.input]
    for r in roots:
        if out.resolve() == r or str(out.resolve()).startswith(str(r) + os.sep):
            raise SystemExit_(2, 'output directory must be outside the input paths')
    if out.exists() and any(out.iterdir()) and not a.force:
        raise SystemExit_(2, 'output directory exists and is not empty (use --force to reuse it)')
    results, T, V = [], [], []
    for f in files:
        try:
            rel = os.path.relpath(f, os.path.commonpath([str(Path(p).resolve().parent if Path(p).is_file() else Path(p).resolve()) for p in a.input] + [str(f.resolve().parent)]))
            raw = f.read_bytes()
            if b'\x00' in raw:
                raise UnicodeDecodeError('utf-8', raw, 0, 1, 'NUL byte')
            text = raw.decode('utf-8')
        except UnicodeDecodeError:
            V.append({'file': str(f), 'line': 0, 'kind': 'file cannot be decoded as UTF-8 text', 'detail': ''}); continue
        new, t, v = sanitize_text(rel, text, dev, prods, a.mode, a.allow_host)
        T += t; V += v; results.append((rel, text, new))
    report = {'mode': a.mode, 'files_scanned': len(files), 'transformations': T, 'violations': V, 'status': 'REJECTED' if V else 'SANITIZED',
              'dev_ref': dev, 'prod_refs_replaced': prods}
    sub = {}
    for rel, text, new in results:
        key = sig_key(text)
        if key and text != new:
            for pr in prods:
                if re.search(re.escape(pr), text, re.I) and not all(in_ranges(m.start(), scan_regions(text)[0]) for m in re.finditer(re.escape(pr), text, re.I)):
                    sub.setdefault(pr, []).append(key)
    rules_doc = {'version': 1, 'substitutions': [{'from': pr, 'to': dev, 'keys': sorted(set(k)),
                 'reason': 'documented sanitization: production project reference replaced by the development reference'} for pr, k in sub.items()], 'allowed_differences': []}
    out.mkdir(parents=True, exist_ok=True)
    lines = [f'sanitize_schema report — status: {report["status"]} — mode: {a.mode} — files scanned: {len(files)}',
             f'transformations: {len(T)}   violations: {len(V)}']
    for t in T:
        lines.append(f'  TRANSFORM {t["file"]}:{t["line"]}:{t["col"]} [{t["rule"]}]  {t["before"]}  =>  {t["after"]}')
    for v in V:
        lines.append(f'  REJECT    {v["file"]}:{v["line"]} {v["kind"]} {v["detail"]}')
    (out / 'sanitization_report.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    (out / 'sanitization_report.json').write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding='utf-8')
    print('\n'.join(lines))
    if V:
        print('REJECTED: no sanitized files were written.', file=sys.stderr)
        return 1
    for rel, text, new in results:
        dst = out / 'sanitized' / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(new, encoding='utf-8')
    (out / 'sanitization_rules.json').write_text(json.dumps(rules_doc, indent=1), encoding='utf-8')
    return 0


class SystemExit_(Exception):
    def __init__(self, code, msg):
        super().__init__(msg); self.code = code


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--input', nargs='+', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--dev-ref', required=True)
    ap.add_argument('--prod-ref', action='append', required=True)
    ap.add_argument('--mode', choices=['schema', 'seed'], default='schema')
    ap.add_argument('--allow-host', action='append', default=[])
    ap.add_argument('--force', action='store_true')
    try:
        a = ap.parse_args(argv)
        return run(a)
    except SystemExit_ as e:
        print(f'ERROR: {e}', file=sys.stderr); return e.code
    except FileNotFoundError as e:
        print(f'ERROR: input not found: {e}', file=sys.stderr); return 2
    except SystemExit as e:
        return 2 if e.code not in (0, None) else 0


if __name__ == '__main__':
    sys.exit(main())
