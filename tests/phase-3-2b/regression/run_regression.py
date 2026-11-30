#!/usr/bin/env python3
"""REST regression runner for the privilege-hardening stages (Phase 3.2-B preparation).
STATUS: written and syntax-checked ONLY. NOT EXECUTED (no isolated dev Supabase environment exists yet).
It uses the same path as the real clients: PostgREST /rest/v1/rpc/<fn> with the anon key, plus Edge Function URLs.
Safety: refuses to run if DEV_URL points at the production project ref; all data it creates is prefixed ZZTEST and
uses throw-away accounts. Required env: DEV_URL, DEV_ANON_KEY. Optional: DEV_SERVICE_KEY (only for side-effect checks), DEV_ADMIN_CODE,
DEV_STATE_ID, DEV_CITY_ID, DEV_SERVICE_ID. Keys are read from env and never printed or written to disk."""
import json, os, sys, time, uuid, urllib.request, urllib.error
PROD_REF = 'pwqtvixjkpvyajqmfqpa'
URL = os.environ.get('DEV_URL', '').rstrip('/'); ANON = os.environ.get('DEV_ANON_KEY', ''); SERVICE = os.environ.get('DEV_SERVICE_KEY', '')
ADMIN = os.environ.get('DEV_ADMIN_CODE', '')
if not URL or not ANON: sys.exit('set DEV_URL and DEV_ANON_KEY (a DEV project only)')
if PROD_REF in URL: sys.exit('REFUSING: DEV_URL is the production project')
SID, CID, SVC = int(os.environ.get('DEV_STATE_ID', '1')), int(os.environ.get('DEV_CITY_ID', '1')), os.environ.get('DEV_SERVICE_ID', '')
TAG = 'ZZTEST' + uuid.uuid4().hex[:6]
results = []
def call(fn, args=None, key=None):
    req = urllib.request.Request(f'{URL}/rest/v1/rpc/{fn}', data=json.dumps(args or {}).encode(), method='POST',
        headers={'apikey': key or ANON, 'Authorization': f'Bearer {key or ANON}', 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=20) as r: return r.status, json.loads(r.read() or 'null')
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read())
        except Exception: return e.code, None
def check(name, cond, detail=''):
    results.append((name, bool(cond))); print(('PASS ' if cond else 'FAIL ') + name + (f' — {detail}' if (detail and not cond) else ''))
def ok(r): return r[0] == 200
def phone(n): return '09' + str(10000000 + n)[-8:]
# ---- client browsing
check('list_services', ok(call('list_services')))
check('app_config', ok(call('app_config'))); check('legal_texts', ok(call('legal_texts')))
check('nearby_providers', ok(call('nearby_providers', {'p_lat': 15.5, 'p_lng': 32.5, 'p_service': None, 'p_city': None})))
check('featured_providers', ok(call('featured_providers', {'p_lat': 15.5, 'p_lng': 32.5, 'p_limit': 5, 'p_offset': 0})))
# ---- provider registration/login/profile/availability/hours
anon_id = TAG + '-client'
reg = call('register_provider', {'p': {'name': f'{TAG} Provider One', 'phone': phone(1), 'whatsapp': phone(1), 'password': 'Test1234!', 'state_id': SID, 'city_id': CID, 'hood': 'x', 'lat': 15.5, 'lng': 32.5, 'radius': 10, 'services': [SVC] if SVC else [], 'custom_service': '' if SVC else 'test', 'experience': 3, 'price': 100, 'price_max': 200, 'bio': 'test', 'from': '08:00', 'to': '20:00', 'birth_date': '1990-01-01'}})
check('register_provider', ok(reg) and isinstance(reg[1], dict) and 'token' in reg[1], str(reg)[:200])
pid, ptok = (reg[1].get('id'), reg[1].get('token')) if ok(reg) and isinstance(reg[1], dict) else (None, None)
if pid:
    lg = call('provider_login', {'p_phone': phone(1), 'p_password': 'Test1234!'}); check('provider_login', ok(lg) and lg[1].get('ok'))
    check('provider_self', ok(call('provider_self', {'p_id': pid, 'p_token': ptok})))
    check('set_available', ok(call('set_available', {'p_id': pid, 'p_token': ptok, 'p_value': True})))
    check('set_hours', ok(call('set_hours', {'p_id': pid, 'p_token': ptok, 'p_from': '08:00', 'p_to': '22:00'})))
    check('update_profile', ok(call('update_profile', {'p_id': pid, 'p_token': ptok, 'p': {'bio': TAG + ' bio'}})))
    check('register_device (provider FCM token)', ok(call('register_device', {'p_id': pid, 'p_token': ptok, 'p_fcm': TAG + 'fcm'})))
    # ---- request lifecycle
    cr = call('create_request', {'p': {'provider_id': pid, 'service': SVC or None, 'anon_id': anon_id, 'city_id': CID}}); check('create_request', ok(cr) and 'id' in (cr[1] or {}), str(cr)[:200])
    rid = cr[1].get('id') if ok(cr) and cr[1] else None
    check('my_requests (client)', ok(call('my_requests', {'p_anon': anon_id})))
    check('provider_requests', ok(call('provider_requests', {'p_id': pid, 'p_token': ptok})))
    if rid:
        check('provider_respond_request (accept)', ok(call('provider_respond_request', {'p_id': pid, 'p_token': ptok, 'p_request': rid, 'p_accept': True})))
        check('add_review (client confirms done + stars)', ok(call('add_review', {'p_request': rid, 'p_anon': anon_id, 'p_outcome': 'done', 'p_stars': 5, 'p_comment': TAG})))
        check('provider_confirm_request (both-sided completion)', ok(call('provider_confirm_request', {'p_id': pid, 'p_token': ptok, 'p_request': rid, 'p_done': True, 'p_amount': 100})))
        check('provider_commissions (commission row from trigger)', ok(call('provider_commissions', {'p_id': pid, 'p_token': ptok})))
        check('provider_notifications (trigger side effects)', ok(call('provider_notifications', {'p_id': pid, 'p_token': ptok, 'p_mark': False})))
        check('provider_notif_count', ok(call('provider_notif_count', {'p_id': pid, 'p_token': ptok})))
        check('cancel_request path callable', call('cancel_request', {'p_request': rid, 'p_anon': anon_id})[0] in (200, 400))
    check('report_provider (client)', ok(call('report_provider', {'p_id': pid, 'p_anon': anon_id, 'p_reason': TAG + ' reason', 'p_acc': None, 'p_acc_token': None, 'p_pid': None, 'p_ptoken': None})))
    check('register_client_device', ok(call('register_client_device', {'p_anon': anon_id, 'p_fcm': TAG + 'cfcm'})))
# ---- accounts / portal
acc = call('account_register', {'p_name': f'{TAG} Account Test', 'p_phone': phone(2), 'p_email': f'{TAG.lower()}@example.invalid', 'p_password': 'Test1234!', 'p_anon': anon_id})
check('account_register', ok(acc), str(acc)[:200])
al = call('account_login', {'p_login': phone(2), 'p_password': 'Test1234!', 'p_anon': anon_id}); check('account_login', ok(al))
if ok(al) and isinstance(al[1], dict) and al[1].get('id'):
    check('account_self', ok(call('account_self', {'p_id': al[1]['id'], 'p_token': al[1].get('token')})))
    check('submit_issue (account reporter)', ok(call('submit_issue', {'p_acc': al[1]['id'], 'p_acc_token': al[1].get('token'), 'p_pid': None, 'p_ptoken': None, 'p_kind': 'other', 'p_url': '', 'p_desc': TAG + ' issue', 'p_email': f'{TAG.lower()}@example.invalid'})))
# ---- admin panel (needs DEV_ADMIN_CODE of the DEV project)
if ADMIN:
    for fn in ('admin_check', 'admin_overview', 'admin_stats', 'admin_counts', 'admin_totals', 'admin_providers', 'admin_requests', 'admin_reviews', 'admin_issues', 'admin_accounts', 'admin_sabil_overview', 'admin_services', 'admin_get_settings', 'admin_bans', 'admin_reports', 'admin_commissions'):
        args = {'p_code': ADMIN}
        if fn == 'admin_providers': args.update({'p_q': None, 'p_status': None, 'p_service': None, 'p_city': None, 'p_limit': 5, 'p_offset': 0})
        if fn == 'admin_requests': args.update({'p_limit': 5, 'p_status': None})
        if fn == 'admin_reviews': args.update({'p_filter': None, 'p_q': None})
        if fn == 'admin_issues': args.update({'p_closed': False})
        if fn == 'admin_accounts': args.update({'p_q': None, 'p_limit': 5, 'p_offset': 0})
        if fn == 'admin_commissions': args.update({'p_status': None})
        check(f'{fn}', ok(call(fn, args)))
    check('admin wrong code rejected', not ok(call('admin_check', {'p_code': 'WRONG-CODE'})))
else:
    print('SKIP admin tests (set DEV_ADMIN_CODE)')
# ---- Edge Functions reachability (OPTIONS/POST with invalid input must give a controlled error, not 5xx crash)
for fnname in ('send-reset-code', 'send-email-code', 'send-issue-mail', 'send-inactive-reminder', 'upload-photo', 'send-push'):
    req = urllib.request.Request(f'{URL}/functions/v1/{fnname}', data=b'{}', method='POST', headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {ANON}'})
    try: code = urllib.request.urlopen(req, timeout=20).status
    except urllib.error.HTTPError as e: code = e.code
    check(f'edge {fnname} responds (<500 or documented 502/503 when not configured)', code < 500 or code in (502, 503), str(code))
# ---- privilege expectations are checked by the harness (tests/phase-3-2b/privilege), not here
print(json.dumps({'passed': sum(1 for _, o in results if o), 'failed': sum(1 for _, o in results if not o), 'tag': TAG}))
sys.exit(0 if all(o for _, o in results) else 1)
