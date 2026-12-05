# بيانات محاكاة للشاشات المتفرقة (about/legal/report/location/hooks). المفاتيح في الحالة المشتركة تبدأ بـ m_
import time
def _set(a, s):
    if a.get('reset'): s.clear()
    s.update({k: v for k, v in a.items() if k != 'reset'}); return True
def promo(a, s):
    return s.get('m_promo')
def issue(a, s):
    if s.get('m_issue_err'): raise MockError(s['m_issue_err'], 400)
    return 77
def mail(a, s):
    if s.get('m_mail_err'): raise MockError('x', 500)
    return {'ok': True}
def cfg(a, s):
    c = {'support_whatsapp': '+249912345678', 'support_email': 'help@example.com', 'commission_pct': 5, 'commission_fixed': 0, 'min_build': 0, 'latest_build': 0, 'update_url': '', 'update_msg': '', 'closed_states': s.get('m_closed', ''), 'price_floor': 10000, 'price_cap': 1000000, 'show_done_count': True, 'done_count': 4, 'show_play': True, 'play_url': 'https://play.google.com/store/apps/details?id=net.saqapp.sanayei&hl=ar&gl=SD&referrer=utm_source%3Dweb'}
    c.update(s.get('m_cfg') or {}); return c
def legal(a, s):
    return s.get('m_legal') or {'privacy': '', 'terms': '', 'updated': int(time.time() * 1000)}
HANDLERS = {'_misc_set': _set, 'promo_latest': promo, 'submit_issue': issue, 'send-issue-mail': mail, 'app_config': cfg, 'legal_texts': legal}
