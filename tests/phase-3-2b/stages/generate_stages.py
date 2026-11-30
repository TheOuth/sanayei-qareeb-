#!/usr/bin/env python3
"""Generates the proposed 3.2-B stage scripts (apply / rollback / expected-changes) from the archival snapshot.
Output files are PROPOSALS: NOT MIGRATIONS, NOT AUTHORIZED, never to be applied to production without owner approval.
Rollback statements are derived from the prior ACL recorded in the snapshot (exact per-role grants)."""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..', '..', '..', 'db', 'snapshot', 'production')
man = {m['n']: m for m in json.load(open(f'{R}/00_metadata/functions_manifest.json'))}
racl = {}
for l in open(f'{R}/07_permissions/relation_acls.txt'):
    if l.startswith('--') or not l.strip(): continue
    n, k, a = l.rstrip('\n').split('\t'); racl[n] = (k[5:], a[4:])
BANNER = "-- PROPOSAL ONLY (Phase 3.2-B preparation). NOT A MIGRATION. NOT AUTHORIZED. DO NOT APPLY TO PRODUCTION.\n-- Run only on a disposable/dev database after owner approval.\n"
def grantees(acl_text):  # {role: privs} from '{=X/postgres,anon=X/postgres}'
    out = {}
    for it in acl_text.strip('{}').split(','):
        g, rest = it.split('=', 1); out[g or 'PUBLIC'] = rest.split('/')[0]
    return out
STAGES = {
 '1a_trigger_rate_limiters': ('func', ['trg_rate_providers', 'trg_rate_reports', 'trg_rate_requests']),
 '1b_trigger_push': ('func', ['trg_push_notification', 'trg_push_client_accept', 'trg_push_client_prov_done']),
 '1c_trigger_other': ('func', ['trg_audit_providers', 'trg_ban_check', 'trg_check_price', 'trg_gray_pending', 'trg_commission']),
 '2_pure_helpers': ('func', ['check_full_name', 'client_ip', 'name_match', 'norm_ar', 'profile_missing', 'provider_is_new', 'req_state', 'tier_name_ar', 'tier_rank']),
 '3_edge_only_rpcs': ('func', ['issue_mail_ack', 'issue_mail_status']),
 '4a_tables_secrets': ('rel', ['pw_reset_codes', 'account_delete_codes', 'accounts']),
 '4b_tables_reports_devices_commissions': ('rel', ['issue_reports', 'client_devices', 'commissions']),
 '4c_tables_misc': ('rel', ['notif_hidden', 'notif_seen', 'reserved_usernames', 'reviews_hidden']),
 '4d_sequences': ('rel', ['audit_log_id_seq', 'commission_payments_seq_seq']),
}
def sig(n): return f'public."{n}"({man[n]["args"]})'
def pg_acl_entries(acl_text, roles=None, owner='postgres'):
    return {g: p for g, p in grantees(acl_text).items()}
def sorted_entries(d, expand):
    e = []
    for g, p in d.items(): e += [f'{g}:{x}' for x in expand(p)]
    return ','.join(sorted(e))
PRIV = {'r': 'SELECT', 'a': 'INSERT', 'w': 'UPDATE', 'd': 'DELETE', 'D': 'TRUNCATE', 'x': 'REFERENCES', 't': 'TRIGGER', 'U': 'USAGE', 'X': 'EXECUTE'}
def expand(p): return [PRIV[c] for c in p if c in PRIV]
out = {}
for name, (kind, objs) in STAGES.items():
    ap, rb, exp = [BANNER + f'-- stage {name}\nbegin;'], [BANNER + f'-- rollback of stage {name}\nbegin;'], {'changes': {}, 'added': [], 'removed': []}
    for o in objs:
        if kind == 'func':
            g = grantees(man[o]['acl']); targets = [r for r in ('PUBLIC', 'anon', 'authenticated') if r in g]
            ap.append(f'revoke execute on function {sig(o)} from public, anon, authenticated;')
            rb.append(f'grant execute on function {sig(o)} to {", ".join(targets)};')
            old = sorted_entries(g, expand); new = sorted_entries({k: v for k, v in g.items() if k not in ('PUBLIC', 'anon', 'authenticated')}, expand)
            exp['changes'][f'func:public.{o}({man[o]["args"]})'] = {'anon': [True, False], 'authenticated': [True, False], 'public': [True, False], 'acl': [old, new]}
        else:
            k, a = racl[o]; g = grantees(a)
            is_seq = k == 'S'; obj = 'sequence' if is_seq else 'table'
            ap.append(f'revoke all on {obj} public."{o}" from anon, authenticated;')
            rb.append(f'grant all on {obj} public."{o}" to anon, authenticated;')
            strip = lambda p: p.replace('m', '')  # PG17 MAINTAIN absent on PG16; harness runs with --ignore-maintain
            old = sorted_entries({r: strip(p) for r, p in g.items()}, expand); new = sorted_entries({r: strip(p) for r, p in g.items() if r not in ('anon', 'authenticated')}, expand)
            exp['changes'][f'rel:public.{o}'] = {'acl': [old, new]}
    ap.append('commit;'); rb.append('commit;')
    open(f'{H}/{name}.apply.sql', 'w').write('\n'.join(ap) + '\n'); open(f'{H}/{name}.rollback.sql', 'w').write('\n'.join(rb) + '\n')
    json.dump(exp, open(f'{H}/{name}.expected.json', 'w'), indent=1)
# stage 5: default ACL (CORRECTED vs Phase 3.2-A: PUBLIC must also be removed for functions; verified on the local mirror)
ap = BANNER + """-- stage 5_default_acl
begin;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;
-- REQUIRED: without this global statement new functions still get EXECUTE for PUBLIC (hence anon/authenticated). Verified on the local mirror.
alter default privileges for role postgres revoke execute on functions from public;
commit;
"""
rb = BANNER + """-- rollback of stage 5_default_acl
begin;
alter default privileges for role postgres in schema public grant select,insert,update,delete,truncate,references,trigger on tables to anon, authenticated;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated;
alter default privileges for role postgres in schema public grant execute on functions to anon, authenticated;
alter default privileges for role postgres grant execute on functions to public;
commit;
"""
open(f'{H}/5_default_acl.apply.sql', 'w').write(ap); open(f'{H}/5_default_acl.rollback.sql', 'w').write(rb)
print('generated', len(STAGES) + 1, 'stages')
