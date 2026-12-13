import time
NOW = int(time.time() * 1000)
HANDLERS = {
    'provider_public_portfolio': lambda a, s: [{'img': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="%232B8CF0"/></svg>', 'cap': 'تركيب مضخة'}, {'img': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="%23F08C2B"/></svg>', 'cap': 'صيانة'}],
    'list_banners': lambda a, s: [{'url': 'https://example.com/ad', 'img': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400"><rect width="1200" height="400" fill="%23F08C2B"/></svg>'}, {'img': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400"><rect width="1200" height="400" fill="%231B6EDB"/></svg>'}],
    'provider_public_jobs': lambda a, s: [{'service': 'سباكة', 'icon': '🔧', 'ts': NOW - 86400000 * i} for i in range(1, 6)] + [{'service': 'كهرباء', 'icon': '💡', 'ts': NOW - 86400000 * 9}],
    'provider_public_reviews': lambda a, s: [{'stars': 5, 'comment': 'شغل ممتاز وسريع', 'success': True, 'ts': NOW - 3600000 * 30}, {'stars': 3, 'comment': '', 'success': True, 'ts': NOW - 86400000 * 4}],
    'provider_notifications': lambda a, s: {'items': [
        {'id': 1, 'kind': 'badge:green', 'title': '🎉 مبروك! نلت الشارة الخضراء', 'body': 'أكملت 5 خدمات.', 'ts': NOW - 5000000, 'unread': True},
        {'id': 2, 'kind': 'badge_down:green', 'title': 'انخفض مستوى شارتك', 'body': 'تقييم منخفض', 'ts': NOW - 90000000, 'unread': False},
        {'id': 3, 'kind': 'name_ok', 'title': '✅ تم قبول طلب تغيير الاسم', 'body': 'الاسم الجديد: علي', 'ts': NOW - 9000000, 'unread': False},
        {'id': 4, 'kind': 'account', 'title': 'رسالة من الإدارة', 'body': 'مرحبًا بك', 'ts': NOW - 99000000, 'unread': False}]},
    'provider_id_by_username': lambda a, s: '00000000-0000-0000-0000-000000000001' if str(a.get('p', '')).startswith('mohamed') else None,
    'notif_mark_read': lambda a, s: True,
}
