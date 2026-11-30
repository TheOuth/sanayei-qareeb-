#!/usr/bin/env python3
"""Compare two privilege captures (capture.sql output) and verify the differences equal an expected-changes file.
Usage: privilege_diff.py BEFORE.json AFTER.json [--expected stage.expected.json] [--ignore-maintain] [--scope func,rel,defacl,...]
Exit 0: no differences (no --expected) or differences == expected exactly. Exit 1: anything else (unexpected, missing, extra).
Capture files may be raw psql output or the Supabase execute_sql wrapper JSON."""
import json, re, sys
def load(path, ignore_maintain=False):
    s = open(path).read()
    try:
        o = json.loads(s)
        if isinstance(o, dict) and 'result' in o:
            m = re.search(r'<untrusted-data-[^>]+>\n(.*)\n</untrusted-data', o['result'], re.S); o = json.loads(m.group(1))
        if isinstance(o, list) and o and isinstance(o[0], dict) and 'capture' in o[0]: o = o[0]['capture']
    except Exception:
        o = json.loads(s.strip().splitlines()[0])
    if isinstance(o, str): o = json.loads(o)
    d = {x['k']: {k: v for k, v in x.items() if k != 'k'} for x in o}
    if ignore_maintain:
        for k, v in d.items():
            if k.startswith('rel:') and 'acl' in v: v['acl'] = ','.join(p for p in v['acl'].split(',') if not p.endswith(':MAINTAIN'))
    return d
def diff(a, b):
    ch, added, removed = {}, sorted(set(b) - set(a)), sorted(set(a) - set(b))
    for k in sorted(set(a) & set(b)):
        f = {x: [a[k].get(x), b[k].get(x)] for x in set(a[k]) | set(b[k]) if a[k].get(x) != b[k].get(x)}
        if f: ch[k] = f
    return {'changes': ch, 'added': added, 'removed': removed}
def main():
    args = sys.argv[1:]; im = '--ignore-maintain' in args
    if im: args.remove('--ignore-maintain')
    exp = None
    if '--expected' in args:
        i = args.index('--expected'); exp = json.load(open(args[i + 1])); del args[i:i + 2]
    sc = None
    if '--scope' in args:
        i = args.index('--scope'); sc = tuple(x + ':' for x in args[i + 1].split(',')); del args[i:i + 2]
    A, B = load(args[0], im), load(args[1], im)
    if sc: A = {k: v for k, v in A.items() if k.startswith(sc)}; B = {k: v for k, v in B.items() if k.startswith(sc)}
    d = diff(A, B)
    if exp is None:
        print(json.dumps(d, indent=1)); ok = not (d['changes'] or d['added'] or d['removed'])
        print('IDENTICAL' if ok else 'DIFFERENT'); sys.exit(0 if ok else 1)
    e = {'changes': exp.get('changes', {}), 'added': exp.get('added', []), 'removed': exp.get('removed', [])}
    # compare only the fields named in expected (acl text is checked via boolean fields + acl when given)
    bad = []
    for k, f in d['changes'].items():
        if k not in e['changes']: bad.append(f'UNEXPECTED change {k}: {f}'); continue
        for fld, (o, n) in f.items():
            if fld not in e['changes'][k]: bad.append(f'UNEXPECTED field {k}.{fld}: {o} -> {n}')
            elif e['changes'][k][fld] != [o, n]: bad.append(f'WRONG value {k}.{fld}: got {[o, n]} expected {e["changes"][k][fld]}')
        for fld in e['changes'][k]:
            if fld not in f: bad.append(f'MISSING expected field change {k}.{fld}')
    for k in e['changes']:
        if k not in d['changes']: bad.append(f'MISSING expected change {k}')
    if d['added'] != sorted(e['added']): bad.append(f"added mismatch: got {d['added']} expected {e['added']}")
    if d['removed'] != sorted(e['removed']): bad.append(f"removed mismatch: got {d['removed']} expected {e['removed']}")
    print('\n'.join(bad) if bad else f"OK: {len(d['changes'])} changed objects match expected exactly; nothing else changed")
    sys.exit(1 if bad else 0)
if __name__ == '__main__': main()
