# بيانات محاكاة لشاشات الزبون (الرئيسية، القائمة، الملف، طلباتي)
import time
NOW = int(time.time() * 1000)
CATS = ['home', 'energy', 'cars', 'devices', 'personal', 'education', 'other']
SVC = [('plumbing', 'سباكة', '🔧', 'home', True, 1, 'الأكثر طلبًا'), ('electric', 'كهرباء', '⚡', 'energy', True, 2, ''), ('solar', 'طاقة شمسية وبطاريات', '☀️', 'energy', True, 3, 'جديد'),
       ('ac', 'تكييف وتبريد', '❄️', 'home', False, 0, ''), ('carpentry', 'نجارة', '📐', 'home', False, 0, ''), ('mobile', 'صيانة موبايلات', '📱', 'devices', False, 0, ''),
       ('cleaning', 'نظافة منزلية', '🧹', 'personal', False, 0, ''), ('transport', 'توصيل ونقل', '🚚', 'cars', False, 0, ''), ('other', 'أخرى', '➕', 'other', False, 0, '')]
def prov(i, **k):
    p = {'id': 'p%d' % i, 'name': 'محمد أحمد عثمان حسن', 'services': ['plumbing', 'electric'], 'state_id': 'khartoum', 'city_id': 'omdurman', 'hood': 'الثورة', 'experience': 5, 'price': 20000, 'price_max': 50000,
         'bio': 'سباك محترف، أعمل بإتقان وأمانة', 'from': '08:00', 'to': '20:00', 'available': True, 'off': None, 'seen_s': 60, 'photo': '', 'verified': False, 'jobs': 7, 'tier': 'green', 'username': 'mohamed%d' % i,
         'age': 30, 'distance_km': 2.5, 'rating': 4.6, 'rating_n': 9, 'ok': 8, 'fail': 1, 'is_new': False, 'state_closed': False, 'reply_pct': 90, 'reply_n': 12, 'demo': False, 'joined': '2026-11-21'}
    p.update(k); return p
NAMES = ['محمد أحمد عثمان حسن', 'علي محمود إبراهيم صالح', 'خالد عمر يوسف آدم', 'أحمد الطيب موسى إدريس', 'عمر فاروق بشير نور', 'يوسف حامد عبدالله سالم', 'ياسر عوض كريم بابكر', 'مصطفى جلال حسين محجوب',
         'بكري عبدالرحيم سعيد عمر', 'هاشم الأمين ميرغني علي', 'تاج السر عثمان بخيت دفع', 'مجدي صلاح الدين حمد النيل', 'إسماعيل جبريل آدم دوسة', 'نادر سليمان بشارة عيسى']
def featured_all():
    out = []
    for i, n in enumerate(NAMES):
        kw = {'name': n, 'jobs': [7, 30, 1, 120, 0, 12][i % 6], 'tier': ['green', 'blue', '', 'gold', 'gray', 'green'][i % 6], 'seen_s': [60, 4000, 90000, 200000, None, 600][i % 6], 'available': i % 3 != 2,
              'off': None if i % 3 != 2 else ('hours' if i % 2 else 'busy'), 'services': [['plumbing', 'electric'], ['ac'], ['solar', 'mobile', 'cleaning']][i % 3]}
        if i % 5 == 2: kw.update(rating=None, rating_n=0, is_new=True, reply_pct=None)
        if i == 4: kw.update(photo='https://127.0.0.1:1/x.png', reply_pct=40)
        out.append(prov(i + 1, **kw))
    return out
ALL = featured_all()
def featured(a, s):
    off = a.get('p_offset') or 0; lim = a.get('p_limit') or 12
    if s.get('feat_err'): raise MockError('Failed host', 500)
    return {'items': ALL[off:off + lim], 'more': off + lim < len(ALL)}
def nearby(a, s):
    m = s.get('nearby', 'normal')
    if m == 'err': raise MockError('Failed host', 500)
    if m == 'empty': return {'tier': 'none', 'items': []}
    return {'tier': m, 'items': ALL[:4]}
def getp(a, s):
    i = a.get('p_id')
    if i == 'err': raise MockError('Failed host', 500)
    if i == 'gone': return None
    base = next((p for p in ALL if p['id'] == i), None) or prov(99)
    p = dict(base)
    hist = [{'state': k, 'icon': ic, 'service': sv, 'ts': NOW - n * 86400000} for n, (k, ic, sv) in enumerate([('done', '🔧', 'سباكة'), ('open', '⚡', 'كهرباء'), ('failed', '🔧', 'سباكة'), ('not_agreed', '⚡', 'كهرباء'), ('disputed', '🔧', 'سباكة'), ('done', '⚡', 'كهرباء')])]
    revs = [{'stars': 5, 'success': True, 'comment': 'شغل نظيف وسريع، شكرًا', 'ts': NOW - 86400000}, {'stars': None, 'success': False, 'comment': '', 'ts': NOW - 3 * 86400000}, {'stars': 3, 'success': True, 'comment': 'جيد', 'ts': NOW - 9 * 86400000}]
    if i == 'p3': p.update(history=[], reviews=[], svc_jobs={})
    else: p.update(history=hist, reviews=revs, svc_jobs={'plumbing': 5, 'electric': 2} if i != 'p5' else {})
    if i == 'closed': p.update(state_closed=True)
    if i == 'one': p.update(services=['plumbing'])
    if i == 'multi': p.update(services=['plumbing', 'electric', 'ac'])
    if i == 'busy': p.update(off='busy', available=False, services=['plumbing'])
    if i == 'nouser': p.pop('username', None); p['username'] = None
    return p
def myreqs(a, s):
    if s.get('req_err'): raise MockError('Failed host', 500)
    return s.setdefault('reqs', [])
def default_reqs():
    def r(i, acc, st='new', pid='p1', ph='0912345678', **k):
        d = {'id': i, 'provider_id': pid, 'provider_name': 'محمد أحمد عثمان حسن', 'service': 'plumbing', 'ts': NOW - i * 3600000, 'accept': acc, 'status': st, 'phone': ph, 'whatsapp': '+249912345678'}
        d.update(k); return d
    return [r(1, 'pending', ph=''), r(2, 'accepted', pid='p2', service='electric'), r(3, 'accepted', pid='p3', ph=''), r(4, 'accepted', st='done'), r(5, 'accepted', st='failed'), r(6, 'declined'), r(7, 'expired'), r(8, 'lapsed'), r(9, 'taken'), r(10, 'cancelled')]
def create(a, s):
    p = a['p']
    if s.get('create_err'): raise MockError(s['create_err'])
    ex = any(x['provider_id'] == p['provider_id'] and x['accept'] == 'pending' for x in s.setdefault('reqs', []))
    if not ex: s['reqs'].insert(0, {'id': 100 + len(s['reqs']), 'provider_id': p['provider_id'], 'provider_name': 'محمد', 'service': p['service'], 'ts': NOW, 'accept': 'pending', 'status': 'new', 'phone': ''})
    return {'existing': True} if ex else {'ok': True}
def cancel(a, s):
    for x in s.get('reqs', []):
        if x['id'] == a['p_request']: x['accept'] = 'cancelled'
    return True
def setst(a, s):
    if a.get('reset'): s.clear()
    s.update({k: v for k, v in a.items() if k != 'reset'}); return True
HANDLERS = {
    '_fx_set': setst,
    'list_services': lambda a, s: [{'id': i, 'name': n, 'icon': ic, 'cat': c, 'featured': f, 'feat_order': o, 'tag': t, 'active': True} for i, n, ic, c, f, o, t in SVC],
    'app_config': lambda a, s: {'closed_states': s.get('closed', ''), 'price_floor': 10000, 'price_cap': 1000000, 'show_done_count': False, 'show_play': False},
    'featured_providers': featured, 'nearby_providers': nearby, 'get_provider': getp, 'my_requests': myreqs, 'create_request': create, 'cancel_request': cancel,
    'provider_requests': lambda a, s: [{'id': 'x1', 'service': 'plumbing', 'ts': NOW - 3600000, 'accept': 'pending', 'client': 'new'}, {'id': 'x2', 'service': 'electric', 'ts': NOW - 7200000, 'accept': 'accepted', 'client': 'done', 'confirm': 'done'},
                                       {'id': 'x3', 'service': 'ac', 'ts': NOW - 9200000, 'accept': 'accepted', 'client': 'failed'}, {'id': 'x4', 'service': 'ac', 'ts': NOW - 9200000, 'accept': 'accepted', 'client': 'new'}, {'id': 'x5', 'service': 'ac', 'ts': NOW, 'accept': 'declined'}],
    'add_review': lambda a, s: (_ for _ in ()).throw(MockError('already')) if s.get('review_err') else True,
    'report_provider': lambda a, s: True,
}
HANDLERS['_fx_defaults'] = lambda a, s: s.__setitem__('reqs', default_reqs()) or True
