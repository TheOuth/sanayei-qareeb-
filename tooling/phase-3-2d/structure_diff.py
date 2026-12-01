#!/usr/bin/env python3
"""structure_diff.py — compare two structure_capture.sql outputs (Phase 3.2-D). Files only: no DB, no network.

Usage: structure_diff.py REFERENCE.json CANDIDATE.json [--sanitized RULES.json] [--scope func,rel,...] [--json OUT.json] [--max-diff-lines N]
  REFERENCE = the side treated as production-like (e.g. snapshot/prod capture); CANDIDATE = the side under test (e.g. dev).
Exit codes: 0 = no unexplained difference and no unused rule; 1 = unexplained difference(s); 2 = malformed input / bad rules / usage.
Nothing is ignored silently: every difference is listed as MISSING, EXTRA, CHANGED, or EXPLAINED (documented by a rule with a reason).

Rules file (JSON):
{"version":1,
 "substitutions":[{"from":"<text>","to":"<text>","keys":["func:public.f()"],"reason":"..."}],   # applied to the REFERENCE function 'def'
 "allowed_differences":[{"key":"meta:server","field":"version","reason":"..."}]}               # optional "reference"/"candidate" values to pin
Every rule needs a non-empty reason. A rule that matches nothing is itself a failure (UNUSED RULE).
"""
import difflib, hashlib, json, re, sys

EXIT_OK, EXIT_DIFF, EXIT_BAD = 0, 1, 2


class BadInput(Exception):
    pass


def load_capture(path):
    try:
        s = open(path, encoding='utf-8').read()
    except Exception as e:
        raise BadInput(f'{path}: cannot read ({e.__class__.__name__})')
    try:
        try:
            o = json.loads(s)
        except json.JSONDecodeError:
            o = json.loads(s.strip().splitlines()[0])      # raw psql -At output: first line
        if isinstance(o, dict) and 'result' in o:             # Supabase execute_sql wrapper
            m = re.search(r'<untrusted-data-[^>]+>\n(.*)\n</untrusted-data', o['result'], re.S)
            if not m:
                raise ValueError('wrapper without data')
            o = json.loads(m.group(1))
        if isinstance(o, list) and o and isinstance(o[0], dict) and 'capture' in o[0]:
            o = o[0]['capture']
        if isinstance(o, str):
            o = json.loads(o)
    except (ValueError, IndexError) as e:
        raise BadInput(f'{path}: not valid capture JSON ({e.__class__.__name__})')
    if not isinstance(o, list) or not o:
        raise BadInput(f'{path}: capture must be a non-empty JSON array')
    d = {}
    for i, x in enumerate(o):
        if not isinstance(x, dict) or not isinstance(x.get('k'), str) or not x['k']:
            raise BadInput(f'{path}: entry {i} has no string key "k"')
        if x['k'] in d:
            raise BadInput(f'{path}: duplicate key {x["k"]}')
        d[x['k']] = {k: v for k, v in x.items() if k != 'k'}
    if 'meta:server' not in d or not isinstance(d['meta:server'].get('major'), int):
        raise BadInput(f'{path}: missing meta:server (not a structure_capture.sql output)')
    for k, v in d.items():
        if k.startswith('func:'):
            for f in ('def', 'md5', 'len'):
                if f not in v:
                    raise BadInput(f'{path}: {k} lacks field {f}')
            if hashlib.md5(v['def'].encode()).hexdigest() != v['md5'] or len(v['def']) != v['len']:
                raise BadInput(f'{path}: {k} definition does not match its md5/len (tampered or truncated capture)')
    return d


def load_rules(path):
    try:
        r = json.load(open(path, encoding='utf-8'))
    except Exception as e:
        raise BadInput(f'{path}: cannot read rules ({e.__class__.__name__})')
    if not isinstance(r, dict) or r.get('version') != 1:
        raise BadInput(f'{path}: rules must be an object with "version": 1')
    for s in r.get('substitutions', []):
        if not all(isinstance(s.get(f), str) and s.get(f) for f in ('from', 'reason')) or not isinstance(s.get('to'), str) or not s.get('keys'):
            raise BadInput(f'{path}: substitution needs from, to, keys and a reason')
    for a in r.get('allowed_differences', []):
        if not all(isinstance(a.get(f), str) and a.get(f) for f in ('key', 'field', 'reason')):
            raise BadInput(f'{path}: allowed_difference needs key, field and a reason')
    return r


def compare(ref, cand, rules=None, scope=None):
    rules = rules or {}
    if scope:
        ref = {k: v for k, v in ref.items() if k.startswith(scope)}
        cand = {k: v for k, v in cand.items() if k.startswith(scope)}
    explained, unused = [], []
    # substitutions are applied to the reference definition of the listed keys
    ref = {k: dict(v) for k, v in ref.items()}
    for s in rules.get('substitutions', []):
        for key in s['keys']:
            if key not in ref or 'def' not in ref[key] or s['from'] not in ref[key]['def']:
                unused.append(f'substitution "{s["from"][:40]}" -> key {key} (key absent or text not present in reference definition)')
                continue
            n = ref[key]['def'].count(s['from'])
            ref[key]['def'] = ref[key]['def'].replace(s['from'], s['to'])
            ref[key]['md5'] = hashlib.md5(ref[key]['def'].encode()).hexdigest()
            ref[key]['len'] = len(ref[key]['def'])
            explained.append({'key': key, 'rule': 'substitution', 'detail': f'{n} occurrence(s) of the documented text replaced', 'reason': s['reason']})
    missing = sorted(set(ref) - set(cand))
    extra = sorted(set(cand) - set(ref))
    changed = {}
    for k in sorted(set(ref) & set(cand)):
        f = {x: [ref[k].get(x), cand[k].get(x)] for x in set(ref[k]) | set(cand[k]) if ref[k].get(x) != cand[k].get(x)}
        if f:
            changed[k] = f
    allowed = rules.get('allowed_differences', [])
    used = [False] * len(allowed)
    info = {}
    for k in list(changed):
        for fld in list(changed[k]):
            for i, a in enumerate(allowed):
                if a['key'] == k and a['field'] == fld and ('reference' not in a or a['reference'] == changed[k][fld][0]) and ('candidate' not in a or a['candidate'] == changed[k][fld][1]):
                    explained.append({'key': k, 'rule': 'allowed_difference', 'detail': f'{fld}: {changed[k][fld][0]!r} -> {changed[k][fld][1]!r}', 'reason': a['reason']})
                    used[i] = True
                    del changed[k][fld]
                    break
        if not changed[k]:
            del changed[k]
    for i, a in enumerate(allowed):
        if not used[i]:
            unused.append(f'allowed_difference {a["key"]}.{a["field"]} (no such difference present)')
    # meta:server: a different PostgreSQL MAJOR version is a real difference; the full version string is informational only
    if 'meta:server' in changed and set(changed['meta:server']) == {'version'}:
        info['meta:server'] = changed.pop('meta:server')
    return {'missing': missing, 'extra': extra, 'changed': changed, 'explained': explained, 'unused_rules': unused, 'info': info,
            'counts': {'reference': len(ref), 'candidate': len(cand)}}


def render(res, max_diff_lines=40):
    L = []
    c = res['counts']
    L.append(f'STRUCTURE DIFF  reference objects={c["reference"]}  candidate objects={c["candidate"]}')
    L.append(f'  missing in candidate: {len(res["missing"])}   extra in candidate: {len(res["extra"])}   changed: {len(res["changed"])}   explained: {len(res["explained"])}   unused rules: {len(res["unused_rules"])}')
    for k in res['missing']:
        L.append(f'MISSING  {k}')
    for k in res['extra']:
        L.append(f'EXTRA    {k}')
    for k, f in res['changed'].items():
        L.append(f'CHANGED  {k}')
        for fld, (a, b) in sorted(f.items()):
            if fld == 'def':
                d = list(difflib.unified_diff(str(a).splitlines(), str(b).splitlines(), 'reference', 'candidate', lineterm='', n=1))
                L.append('    def differs:')
                L.extend('      ' + x for x in d[:max_diff_lines])
                if len(d) > max_diff_lines:
                    L.append(f'      ... {len(d) - max_diff_lines} more diff lines')
            elif fld in ('md5', 'len') and 'def' in f:
                continue
            else:
                L.append(f'    {fld}: {a!r} -> {b!r}')
    for e in res['explained']:
        L.append(f'EXPLAINED  {e["key"]}  [{e["rule"]}] {e["detail"]}  reason: {e["reason"]}')
    for u in res['unused_rules']:
        L.append(f'UNUSED RULE  {u}')
    for k, f in res['info'].items():
        L.append(f'INFO  {k}: ' + ', '.join(f'{fld} differs (informational)' for fld in f))
    bad = bool(res['missing'] or res['extra'] or res['changed'] or res['unused_rules'])
    L.append('RESULT: ' + ('UNEXPLAINED DIFFERENCES' if bad else 'IDENTICAL (all differences, if any, are explained)'))
    return '\n'.join(L), bad


def main(argv):
    args = list(argv)
    def opt(name):
        if name in args:
            i = args.index(name)
            if i + 1 >= len(args):
                raise BadInput(f'{name} needs a value')
            v = args[i + 1]
            del args[i:i + 2]
            return v
    try:
        rules_p, scope_p, json_p, mdl = opt('--sanitized'), opt('--scope'), opt('--json'), opt('--max-diff-lines')
        if len(args) != 2:
            raise BadInput('usage: structure_diff.py REFERENCE.json CANDIDATE.json [--sanitized RULES.json] [--scope p1,p2] [--json OUT] [--max-diff-lines N]')
        ref, cand = load_capture(args[0]), load_capture(args[1])
        rules = load_rules(rules_p) if rules_p else None
        scope = tuple(x if x.endswith(':') else x + ':' for x in scope_p.split(',')) if scope_p else None
        if ref['meta:server']['major'] != cand['meta:server']['major']:
            print(f'NOTE: PostgreSQL major versions differ (reference {ref["meta:server"]["major"]}, candidate {cand["meta:server"]["major"]}).', file=sys.stderr)
        res = compare(ref, cand, rules, scope)
        text, bad = render(res, int(mdl) if mdl else 40)
    except BadInput as e:
        print(f'ERROR: {e}', file=sys.stderr)
        return EXIT_BAD
    print(text)
    if json_p:
        json.dump(res, open(json_p, 'w'), indent=1, ensure_ascii=False)
    return EXIT_DIFF if bad else EXIT_OK


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
