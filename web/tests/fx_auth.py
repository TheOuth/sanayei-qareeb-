# بيانات محاكاة لشاشات الحسابات. التحكم من الاختبار: POST /rest/v1/rpc/_au_set بجسم JSON يُدمج في state.
PROV = '00000000-0000-0000-0000-0000000000a1'
def _set(a, s):
    if a.get('reset'): s.clear()
    s.update({k: v for k, v in a.items() if k != 'reset'}); return True
def login(a, s):
    pw = a.get('p_password')
    if pw == 'rate1': raise MockError('rate_limited', 429)
    if pw == 'locked1': return {'ok': False, 'error': 'locked'}
    if pw == 'secret1':
        return {'ok': True, 'account_id': 'acc1', 'account_token': 'atok1', 'name': 'محمد أحمد عثمان حسن', 'phone': '+249912345678', 'provider_id': PROV, 'provider_token': 'ptok1'}
    if pw == 'banned1':
        s['banned'] = True
        return {'ok': True, 'account_id': 'acc1', 'account_token': 'atok1', 'name': 'محمد أحمد عثمان حسن', 'phone': '+249912345678', 'provider_id': PROV, 'provider_token': 'ptok1'}
    if pw == 'cust1':
        return {'ok': True, 'account_id': 'acc2', 'account_token': 'atok2', 'name': 'زبون تجريبي', 'phone': '+249123456789'}
    return {'ok': False, 'error': 'invalid'}
def provider_self(a, s):
    if s.get('self_err'): raise MockError('Failed host', 500)
    return {'id': PROV, 'name': 'محمد أحمد عثمان حسن', 'photo': '', 'status': 'banned' if s.get('banned') else 'active', 'email': s.get('email', ''), 'email_verified': bool(s.get('email_verified'))}
def ban_info(a, s):
    if s.get('ban_err'): raise MockError('Failed host', 500)
    ap = s.get('appeal')
    return {'reason': s.get('reason', 'التعامل خارج التطبيق'), 'due': s.get('due', 12500.4), 'appeal': ap, 'can_appeal': s.get('can_appeal', True)}
def submit_appeal(a, s):
    if s.get('appeal_err'): raise MockError(s['appeal_err'], 400)
    s['appeal'] = {'status': 'pending', 'body': a.get('p_body'), 'kind': a.get('p_kind')}; return True
def reset(a, s):
    code = a.get('p_code')
    if code == '111111': return {'ok': True, 'id': PROV, 'token': 'ptok-reset'}
    if code == '222222': return {'ok': False, 'error': 'expired'}
    if code == '333333': return {'ok': False, 'error': 'too_many'}
    if code == '444444': return {'ok': False, 'error': 'weak'}
    return {'ok': False, 'error': 'wrong', 'left': 3}
def delete_account(a, s):
    if a.get('p_password') != 'pass123': return {'ok': False, 'error': 'wrong_password'}
    c = a.get('p_code')
    if c is not None and c != '1234': return {'ok': False, 'error': 'wrong_code', 'left': 2}
    return {'ok': True}
HANDLERS = {
    '_au_set': _set, 'account_login': login, 'provider_self': provider_self, 'provider_ban_info': ban_info, 'submit_appeal': submit_appeal,
    'reset_password_with_code': reset, 'delete_account': delete_account,
    'send-reset-code': lambda a, s: {'hint': 'no_email'} if s.get('no_email') else {'ok': True, 'masked': 'mo***@gmail.com'},
    'send-email-code': lambda a, s: {'ok': True},
    'account_become_provider': lambda a, s: {'id': PROV, 'token': 'ptok-new'},
    'register_provider': lambda a, s: {'id': PROV, 'token': 'ptok-reg'},
}
