# بيانات محاكاة لشاشات مقدم الخدمة (لوحة الخدمات، ملفي، العمولة، الرسائل، تغيير الاسم). التحكم: POST _pv_set بجسم JSON يُدمج في state (reset:true يمسح).
import time
NOW = int(time.time() * 1000)
PID = '00000000-0000-0000-0000-0000000000a1'
def _set(a, s):
    if a.get('reset'): s.clear()
    s.update({k: v for k, v in a.items() if k != 'reset'}); return True
def me(s):
    m = {'id': PID, 'name': 'محمد أحمد عثمان حسن', 'photo': '', 'status': 'approved', 'jobs': 7, 'tier': 'green', 'username': 'mohamed1', 'available': True, 'flag': True, 'from': '08:00', 'to': '20:00',
         'reply_pct': 85, 'joined': '2026-11-21', 'commission_due': 12500.4, 'services': ['plumbing', 'electric'], 'pct': 70, 'missing': ['photo', 'bio', 'email'], 'gray_status': 'none', 'birth_date': None, 'email': '', 'email_verified': False}
    m.update(s.get('pv_me') or {}); return m
def provider_self(a, s):
    if s.get('self_err'): raise MockError('Failed host', 500)
    if s.get('forbidden'): raise MockError('forbidden', 403)
    if 'pv_me' not in s:  # توافق مع fx_auth
        return {'id': PID, 'name': 'محمد أحمد عثمان حسن', 'photo': '', 'status': 'banned' if s.get('banned') else 'active', 'email': s.get('email', ''), 'email_verified': bool(s.get('email_verified'))}
    return me(s)
def reqs(s):
    if 'pv_reqs' in s: return s['pv_reqs']
    return [
        {'id': 1, 'service': 'plumbing', 'accept': 'pending', 'ts': NOW - 5 * 60000, 'channel': 'call'},
        {'id': 2, 'service': 'electric', 'accept': 'accepted', 'client': 'new', 'confirm': None, 'ts': NOW - 3 * 3600000, 'channel': 'whatsapp'},
        {'id': 3, 'service': 'plumbing', 'accept': 'accepted', 'client': 'done', 'confirm': None, 'ts': NOW - 5 * 3600000, 'channel': 'call'},
        {'id': 4, 'service': 'electric', 'accept': 'accepted', 'client': 'new', 'confirm': 'done', 'ts': NOW - 7 * 3600000, 'channel': 'call'},
        {'id': 5, 'service': 'plumbing', 'accept': 'accepted', 'client': 'done', 'confirm': 'done', 'ts': NOW - 2 * 86400000, 'channel': 'call'},
        {'id': 6, 'service': 'electric', 'accept': 'declined', 'ts': NOW - 3 * 86400000}, {'id': 7, 'service': 'electric', 'accept': 'expired', 'ts': NOW - 4 * 86400000},
        {'id': 8, 'service': 'plumbing', 'accept': 'accepted', 'client': 'not_agreed', 'confirm': None, 'ts': NOW - 5 * 86400000}]
def provider_requests(a, s):
    if s.get('req_err'): raise MockError('Failed host', 500)
    return reqs(s)
def respond(a, s):
    if s.get('respond') == 'err': raise MockError('rate_limited', 429)
    return s.get('respond', {'ok': True})
def commissions(a, s):
    if s.get('com_err'): raise MockError('Failed host', 500)
    if 'com' in s: return s['com']
    return {'due': [{'service': 'سباكة', 'ts': NOW - 86400000, 'amount': 20000}, {'service': 'كهرباء', 'ts': NOW - 2 * 86400000, 'amount': 5000.4}], 'total': 25000.4, 'amount': 20000, 'text': 'نشكرك على إكمال الخدمة. عمولة التطبيق {amount} جنيه. شكرًا لالتزامك.',
            'account_no': '1234567', 'account_name': 'صنايعي قريب', 'whatsapp': '0912345678',
            'methods': [{'id': 'bankak', 'name': 'بنكك', 'account_no': '1111222', 'account_name': 'اسم بنكك'}, {'id': 'fawry', 'name': 'فوري', 'account_no': '3333', 'account_name': 'اسم فوري'}, {'id': 'ocash', 'name': 'أو كاش', 'account_no': '', 'account_name': ''}, {'id': 'mashreq', 'name': 'مشرق', 'account_no': '5555', 'account_name': 'مشرق'}]}
def _items(s):
    if 'notifs' not in s:
        s['notifs'] = [
            {'id': 'n1', 'kind': 'request', 'title': 'طلب جديد', 'body': 'عميل يطلب خدمة السباكة', 'ts': NOW - 120000, 'unread': True},
            {'id': 'n2', 'kind': 'badge:green', 'title': 'مبروك الشارة الخضراء', 'body': 'حصلت على شارة خضراء لإكمال 5 خدمات', 'ts': NOW - 3 * 3600000, 'unread': True},
            {'id': 'n3', 'kind': 'badge_down:blue', 'title': 'انخفضت شارتك', 'body': 'تراجعت الشارة الزرقاء', 'ts': NOW - 5 * 3600000, 'unread': True},
            {'id': 'n4', 'kind': 'broadcast', 'title': 'رسالة من الإدارة', 'body': 'نص طويل ' * 20 + '\nرابط: https://example.com/page، وبعده نص.', 'ts': NOW - 2 * 86400000, 'unread': False},
            {'id': 'n5', 'kind': 'promo', 'title': 'مسابقة', 'body': 'شاركنا في المسابقة', 'ts': NOW - 3 * 86400000, 'unread': False, 'links': [{'p': 'facebook', 'u': 'https://facebook.com/x', 'l': ''}, {'p': 'tiktok', 'u': 'https://tiktok.com/@x', 'l': 'حسابنا'}, {'p': 'x', 'u': 'http://insecure.com', 'l': ''}]},
            {'id': 'n6', 'kind': 'commission', 'title': 'عمولة', 'body': 'عمولة مستحقة', 'ts': NOW - 4 * 86400000, 'unread': False},
            {'id': 'n7', 'kind': 'update', 'title': 'تحديث جديد', 'body': 'حدّث التطبيق', 'ts': NOW - 5 * 86400000, 'unread': False},
            {'id': 'n8', 'kind': 'completed', 'title': 'أنجزت خدمة', 'body': 'تهانينا', 'ts': NOW - 6 * 86400000, 'unread': False}]
    return s['notifs']
def notifications(a, s):
    if s.get('notif_err'): raise MockError('Failed host', 500)
    return {'items': _items(s)}
def mark_read(a, s):
    ids = a.get('p_ids')
    for n in _items(s):
        if ids is None or n['id'] in ids: n['unread'] = False
    return True
def delete_n(a, s):
    s['notifs'] = [n for n in _items(s) if n['id'] not in a.get('p_ids', [])]; return True
def notif_count(a, s): return sum(1 for n in _items(s) if n['unread']) if 'notifs' in s else 0
def my_nc(a, s): return s.get('namechg')
def req_nc(a, s):
    if s.get('nc_err'): raise MockError('same_name', 400)
    s['namechg'] = {'status': 'pending', 'new_name': a.get('p_new_name'), 'admin_note': ''}; return True
HANDLERS = {'_pv_set': _set, 'provider_self': provider_self, 'provider_requests': provider_requests, 'provider_respond_request': respond, 'provider_confirm_request': lambda a, s: True,
            'provider_remind_client': lambda a, s: s.get('remind', {'ok': True}), 'set_available': lambda a, s: s.setdefault('pv_me', {}).update({'flag': a['p_value'], 'available': a['p_value']}) or True,
            'provider_commissions': commissions, 'provider_notifications': notifications, 'notif_mark_read': mark_read, 'delete_notifications': delete_n, 'provider_notif_count': notif_count,
            'my_name_change': my_nc, 'request_name_change': req_nc}
