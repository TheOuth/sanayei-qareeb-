# بيانات أساسية مشتركة (يمكن للشاشات إضافة ملفات fx_*.py خاصة بها)
import time
def _prov(i, **k):
    p = {'id': '00000000-0000-0000-0000-00000000000%d' % i, 'name': k.get('name', 'محمد أحمد عثمان حسن'), 'services': k.get('services', ['plumbing', 'electric']), 'state_id': 'khartoum', 'city_id': 'omdurman',
         'hood': 'الثورة', 'experience': 5, 'price': 20000, 'price_max': 50000, 'bio': 'سباك محترف، أعمل بإتقان وأمانة', 'from': '08:00', 'to': '20:00', 'available': True, 'off': None, 'seen_s': 60,
         'photo': '', 'verified': False, 'jobs': k.get('jobs', 7), 'tier': k.get('tier', 'green'), 'username': 'mohamed%d' % i, 'age': 30, 'distance_km': 2.5, 'rating': 4.6, 'rating_n': 9, 'ok': 8, 'fail': 1,
         'is_new': False, 'state_closed': False, 'reply_pct': 90, 'reply_n': 12, 'demo': False, 'joined': '2026-11-21'}
    p.update(k); return p
PROVS = [_prov(1), _prov(2, name='علي محمود إبراهيم صالح', jobs=30, tier='blue', seen_s=4000), _prov(3, name='خالد عمر يوسف آدم', jobs=1, tier='', is_new=True, rating=None, rating_n=0)]
HANDLERS = {
    'app_config': lambda a, s: {'support_whatsapp': '+249912345678', 'support_email': 'help@example.com', 'commission_pct': 5, 'commission_fixed': 0, 'min_build': 0, 'latest_build': 0, 'update_url': '', 'update_msg': '', 'closed_states': '', 'price_floor': 10000, 'price_cap': 1000000, 'show_done_count': True, 'done_count': 4, 'show_play': True, 'play_url': 'https://play.google.com/store/apps/details?id=net.saqapp.sanayei'},
    'legal_texts': lambda a, s: {'privacy': 'نص الخصوصية التجريبي', 'terms': 'نص الشروط التجريبي', 'updated': int(time.time() * 1000)},
    'list_services': lambda a, s: [],
    'featured_providers': lambda a, s: PROVS,
    'get_provider': lambda a, s: next((dict(p, svc_jobs={'plumbing': 5, 'electric': 2}, history=[], reviews=[]) for p in PROVS if p['id'] == a.get('p_id')), None),
    'provider_id_by_username': lambda a, s: next((p['id'] for p in PROVS if p['username'] == a.get('p')), None),
    'my_requests': lambda a, s: [],
    'provider_notif_count': lambda a, s: 0,
    'provider_ping': lambda a, s: True,
    'promo_latest': lambda a, s: None,
}
