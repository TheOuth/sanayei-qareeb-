# بيانات محاكاة لشاشة تعديل الملف (/edit). تعتمد على provider_self من fx_provider عبر pv_me.
import json
def _set(a, s):
    if a.get('reset'): s.clear()
    s.update({k: v for k, v in a.items() if k != 'reset'}); return True
def upd(a, s):
    if s.get('upd_err'): raise MockError(s['upd_err'], 400)
    p = a.get('p') or {}
    s.setdefault('pv_me', {}).update({k: v for k, v in p.items() if k not in ('lat', 'lng')}); return True
def send_code(a, s):
    if s.get('code_err'): raise MockError(s['code_err'], 429)
    return {'ok': True}
def verify(a, s):
    r = s.get('verify')
    if r is not None: return r
    return {'ok': a.get('p_code') == '1234', 'error': 'wrong', 'left': 4}
def set_user(a, s):
    if s.get('un_err'): raise MockError(s['un_err'], 400)
    return a['p_username']
def upload(a, s):
    if s.get('up_err'): raise MockError('upload_failed', 500)
    return {'url': 'https://example.com/photo.jpg'}
HANDLERS = {'_pf_set': _set, 'update_profile': upd, 'send-email-code': send_code, 'verify_email_code': verify, 'set_username': set_user, 'upload-photo': upload,
            'my_custom_services': lambda a, s: s.get('custom', [{'name': 'تركيب مكيف سبليت', 'status': 'pending', 'suggest': ''}, {'name': 'خدمة قديمة', 'status': 'rejected', 'suggest': 'سباكة'}, {'name': 'مقبولة', 'status': 'approved'}]),
            'suggest_service': lambda a, s: True}
