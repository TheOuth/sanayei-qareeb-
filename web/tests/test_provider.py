import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_provider/'
os.makedirs(SH, exist_ok=True)
FAILS = []; CALLS = []; PID = '00000000-0000-0000-0000-0000000000a1'
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    api = base + '/rest/v1/rpc/'
    def onreq(r):
        if '/rpc/' in r.url:
            try: CALLS.append((r.url.rsplit('/', 1)[1], json.loads(r.post_data or '{}')))
            except Exception: CALLS.append((r.url.rsplit('/', 1)[1], None))
    page.on('request', onreq)
    page.on('dialog', lambda d: d.accept())
    def pv(**kw): page.evaluate("([u,b])=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.text())", [api + '_pv_set', kw])
    def calls(n): return [a for f, a in CALLS if f == n]
    def nav(h, wait=700):
        if page.evaluate('location.hash') == '#' + h: page.evaluate("()=>{location.hash='#/'}"); page.wait_for_timeout(250)
        page.evaluate("h=>{location.hash='#'+h}", h); page.wait_for_timeout(wait)
    def shot(n): page.screenshot(path=SH + n + '.png', full_page=True)
    def txt(sel='#view'): return page.inner_text(sel)
    def toast(): return page.inner_text('#toast')
    def hashv(): return page.evaluate('location.hash')
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>{localStorage.clear();localStorage.setItem('pid','%s');localStorage.setItem('token','ptok1');localStorage.setItem('me_name','محمد أحمد عثمان حسن')}" % PID)
    pv(reset=True, pv_me={})
    page.reload(); page.wait_for_selector('#boot', state='detached', timeout=8000)
    # ===== لوحة الخدمات =====
    nav('/dash', 900); ok(txt('#barTitle') == 'لوحة الخدمات', 'dash title')
    tx = txt()
    for s in ['أهلًا محمد أحمد 👋', 'عضو منذ نوفمبر 2026', 'ملفك ظاهر للزبائن', 'عمولة مستحقة 12500 جنيه — اضغط لعرض رسالة الإدارة وإرسال الإشعار', 'جديدة', 'قيد التنفيذ', 'مكتملة', 'خدماتك', 'حافظ على حقك',
              'طلبات جديدة', 'اقبل أو اعتذر بسرعة؛ تنتهي مهلة الطلب بعد ساعتين.', 'عميل يطلب هذه الخدمة. اقبل ليظهر له رقمك.', 'قبول', 'اعتذار', '1 خدمة أكّد الزبون إنجازها وتنتظر تأكيدك.',
              'أكّدت إنجاز الخدمة', 'ذكّر الزبون بالتأكيد', 'السجل (4)', 'آخر 60 يومًا: المكتملة والمعتذَر عنها والمنتهية', 'بانتظار تأكيد الزبون. الخدمة لا تُضاف إلى ملفك وشارتك حتى يؤكد.',
              'الزبون أكّد إنجاز الخدمة. أكّدها أنت الآن لتُضاف إلى ملفك.', 'أنجزت الخدمة؟ أكّدها الآن. لا تُحتسب لك إلا بتأكيد الطرفين.', '85%']:
        ok(s in tx, 'dash text ' + s)
    ok(len(calls('provider_requests')) == 1 and calls('provider_requests')[0] == {'p_id': PID, 'p_token': 'ptok1'}, 'provider_requests args')
    ok(page.evaluate("JSON.parse(localStorage['flutter.me_name']||'null')") == 'محمد أحمد عثمان حسن', 'setMe')
    shot('dash')
    page.click('.pv-hist summary'); page.wait_for_timeout(100); tx = txt(); ok('اعتذرت' in tx and 'انتهت المهلة دون رد' in tx and 'خدمة مكتملة ✓ أُضيفت إلى ملفك وتُحتسب في شارتك.' in tx and 'أغلق الزبون الطلب (لم تتفقا).' in tx, 'history'); shot('dash_hist')
    page.click('[data-acc="1"]'); page.wait_for_timeout(500)
    c = calls('provider_respond_request'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_request': 1, 'p_accept': True}, 'respond args %s' % (c[-1:],)); ok('تم القبول. ظهر رقمك للزبون وسيتصل بك' in toast(), 'accept toast'); ok(len(calls('provider_self')) >= 2, 'reload after respond')
    pv(respond={'ok': False, 'state': 'expired'}); page.click('[data-rej="1"]'); page.wait_for_timeout(500); ok('انتهت مهلة هذا الطلب' in toast(), 'expired toast'); ok(calls('provider_respond_request')[-1]['p_accept'] is False, 'decline arg')
    pv(respond={'ok': False, 'state': 'x'}); page.click('[data-rej="1"]'); page.wait_for_timeout(500); ok('لم يعد الطلب متاحًا' in toast(), 'unavailable toast')
    pv(respond={'ok': True}); page.click('[data-rej="1"]'); page.wait_for_timeout(500); ok('تم الاعتذار' in toast(), 'declined toast')
    pv(respond='err'); page.click('[data-rej="1"]'); page.wait_for_timeout(500); ok('محاولات كثيرة' in toast(), 'respond err toast'); pv(respond={'ok': True})
    # تأكيد الخدمة
    page.click('[data-cf="2"]'); page.wait_for_timeout(200); ok('هل تمت الخدمة؟' in txt('.dlg') and 'كهرباء — واتساب' in txt('.dlg') and 'المبلغ المتفق عليه (جنيه)' in txt('.dlg'), 'confirm dlg'); shot('dash_confirm')
    page.fill('#pvAmt', '15000'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(500)
    c = calls('provider_confirm_request'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_request': 2, 'p_done': True, 'p_amount': 15000}, 'confirm args %s' % (c[-1:],))
    page.click('[data-cf="2"]'); page.wait_for_timeout(200); page.click('.dlg [data-a="0"]'); page.wait_for_timeout(400)
    c = calls('provider_confirm_request'); ok(c[-1]['p_done'] is False and c[-1]['p_amount'] is None, 'not done args %s' % (c[-1],))
    page.click('[data-rm="4"]'); page.wait_for_timeout(400); ok('أرسلنا تذكيرًا للزبون' in toast(), 'remind ok'); ok(calls('provider_remind_client')[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_request': 4}, 'remind args')
    pv(remind={'ok': False, 'state': 'too_soon'}); page.click('[data-rm="4"]'); page.wait_for_timeout(400); ok('ذكّرته مؤخرًا. جرّب بعد عدة ساعات' in toast(), 'too_soon'); pv(remind={'ok': False, 'state': 'closed'}); page.click('[data-rm="4"]'); page.wait_for_timeout(400); ok('الطلب مغلق' in toast(), 'closed')
    page.click('.pv-com'); page.wait_for_timeout(500); ok(hashv() == '#/commission', 'commission banner nav ' + hashv())
    nav('/dash', 800); page.click('.msc .btn-t'); page.wait_for_timeout(300); ok(hashv() == '#/edit', 'edit nav'); nav('/dash', 700); page.click('.pv-vis'); page.wait_for_timeout(400); ok(hashv() == '#/me', 'vis nav')
    # حالات أخرى للوحة
    pv(pv_reqs=[], pv_me={'available': False, 'flag': False, 'commission_due': 0}); nav('/dash'); tx = txt()
    ok('لا توجد طلبات. فعّل «متاح الآن» من «ملفي» لتظهر للزبائن.' in tx and 'ملفك غير ظاهر لأن حالتك «غير متاح» — فعّلها من «ملفي»' in tx and 'عمولة مستحقة' not in tx, 'dash empty/unavailable'); shot('dash_empty')
    pv(pv_me={'available': False, 'flag': True}); nav('/dash'); ok('ملفك غير ظاهر الآن لأنك خارج ساعات العمل (8:00 ص - 8:00 م)' in txt(), 'outside hours')
    pv(pv_me={'available': True, 'flag': True}); nav('/dash'); ok('لا توجد طلبات الآن. سنُنبّهك فور وصول طلب جديد.' in txt(), 'empty visible')
    pv(pv_me={'status': 'pending'}); nav('/dash'); ok('حسابك قيد المراجعة. سنتواصل معك على الواتساب للتحقق ثم يظهر ملفك للزبائن.' in txt() and 'جديدة' not in txt(), 'pending'); shot('dash_pending')
    pv(pv_me={'status': 'suspended'}); nav('/dash'); ok('حسابك غير مفعّل حاليًا. تواصل مع الدعم.' in txt(), 'inactive')
    pv(pv_me={'status': 'banned'}); nav('/dash', 1000); ok('حسابك محظور' in txt() and calls('provider_ban_info'), 'banned embeds bannedView'); shot('dash_banned')
    pv(pv_me={'status': 'approved'}, req_err=True); nav('/dash'); ok('جديدة' in txt(), 'requests failure tolerated')
    pv(req_err=False, self_err=True); nav('/dash'); ok('لا يوجد اتصال بالإنترنت' in txt() and page.query_selector('[data-retry]'), 'error retry'); shot('dash_error')
    pv(self_err=False); page.click('[data-retry]'); page.wait_for_timeout(700); ok('جديدة' in txt(), 'retry works')
    pv(forbidden=True); nav('/dash', 900); ok(page.evaluate("JSON.parse(localStorage['flutter.pid']||'null')") is None and hashv() in ('#/', ''), 'forbidden signs out ' + hashv())
    page.evaluate("()=>{localStorage.setItem('pid','%s');localStorage.setItem('token','ptok1');localStorage.setItem('me_name','محمد أحمد عثمان حسن')}" % PID); pv(forbidden=False, pv_reqs=None)
    page.evaluate("()=>{delete 1}") if False else None
    # ===== ملفي =====
    pv(reset=True, pv_me={}); nav('/me', 900); ok(txt('#barTitle') == 'ملفي', 'me title'); tx = txt()
    for s in ['محمد أحمد عثمان حسن', '@mohamed1', 'نشط الآن', 'عضو منذ نوفمبر 2026', 'تعديل الملف', 'شاهد ملفك كما يراه الزبون', 'أضف تاريخ ميلادك الحقيقي من "تعديل الملف" (مطلوب 18+).', 'اكتمال الملف', '70%',
              'ينقصك: الصورة، الوصف (20 حرفًا)، تأكيد البريد (من تعديل الملف)', 'أنا متاح الآن', 'ملفك ظاهر للزبائن', 'أوقفه عندما تكون مشغولًا حتى لا تصلك طلبات لا تستطيع تلبيتها. ساعات العمل تُعدَّل من «تعديل الملف».',
              'شارة خضراء', '7 خدمة مكتملة', 'أكمل ملفك 100% لتُراجَع للحصول على الشارة الرمادية.', 'باقي 18 خدمة للشارة التالية', 'اضغط لمعرفة كيف تحصل على كل شارة. تُحتسب الخدمة عندما يؤكدها الزبون وتؤكدها أنت.',
              'رابط ملفك', 'https://saqapp.net/sanayei/mohamed1', 'نسخ', 'مشاركة', 'شارك رابطك مع زبائنك ليطلبوك مباشرة.', 'حذف حسابي']:
        ok(s in tx, 'me text ' + s)
    shot('me')
    page.click('#pvTg'); page.wait_for_timeout(500); c = calls('set_available'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_value': False}, 'set_available args %s' % (c[-1:],)); ok('غير ظاهر في القوائم' in txt() or 'خارج ساعات العمل' in txt(), 'toggle redraw')
    page.click('#pvTrust'); page.wait_for_timeout(300); ok('شاراتك وكيف تحصل عليها' in txt('.sheet') and 'سبب' not in 'x', 'trust sheet own'); shot('me_trust'); page.click('.sheet [data-close]'); page.wait_for_timeout(200)
    page.click('#pvCopy'); page.wait_for_timeout(300); ok('تم نسخ الرابط' in toast(), 'copy toast')
    page.click('[data-go="/delete-account"]'); page.wait_for_timeout(500); ok(hashv() == '#/delete-account', 'delete nav'); nav('/me', 600)
    page.click('[data-go="/p/%s"]' % PID); page.wait_for_timeout(1000); ok(page.inner_text('#barTitle') == 'مقدم الخدمة', 'view as client nav'); nav('/me', 500); page.click('.pv-c [data-go="/edit"]'); page.wait_for_timeout(300); ok(hashv() == '#/edit', 'edit nav 2')
    pv(pv_me={'pct': 100, 'missing': [], 'birth_date': '1990-01-01', 'jobs': 120, 'tier': 'gold', 'gray_status': 'pending'}); nav('/me', 800); tx = txt()
    ok('ملفك مكتمل. الملفات المكتملة تظهر أعلى في القوائم.' in tx and 'شارة ذهبية' in tx and 'ملفك مكتمل ✓ وينتظر موافقة الإدارة على الشارة الرمادية.' in tx and 'باقي' not in tx and 'أضف تاريخ' not in tx, 'me complete/gold/pending'); shot('me_gold')
    pv(pv_me={'status': 'pending', 'jobs': 0, 'tier': '', 'pct': 40}); nav('/me', 800); ok('حسابك قيد المراجعة' in txt() and 'أنا متاح الآن' not in txt() and 'شاهد ملفك كما يراه الزبون' not in txt(), 'me pending')
    pv(pv_me={'status': 'banned'}); nav('/me', 900); ok('حسابك محظور' in txt(), 'me banned'); pv(self_err=True); nav('/me'); ok(page.query_selector('[data-retry]') is not None, 'me error')
    pv(self_err=False, forbidden=True); nav('/me', 800); ok(page.evaluate("JSON.parse(localStorage['flutter.pid']||'null')") is None, 'me forbidden signout')
    page.evaluate("()=>{localStorage.setItem('pid','%s');localStorage.setItem('token','ptok1');localStorage.setItem('me_name','محمد أحمد عثمان حسن')}" % PID); pv(reset=True, pv_me={})
    # ===== العمولة =====
    nav('/commission', 900); ok(txt('#barTitle') == 'رسالة من الإدارة', 'com title'); tx = txt()
    for s in ['تهانينا على إكمال الخدمة', 'نشكرك على إكمال الخدمة. عمولة التطبيق 25,000 جنيه. شكرًا لالتزامك.', 'عدد الخدمات المستحقة: 2 — الإجمالي 25,000 جنيه', 'طريقة الدفع', 'اختر التطبيق الذي ستحوّل منه ليظهر لك رقم الحساب', 'بنكك', 'فوري', 'أو كاش', 'مشرق',
              'إرسال الإشعار عبر واتساب', 'الخدمات المستحقة', 'سباكة', '20,000 جنيه', '5,000 جنيه', 'تبقى هذه الرسالة ظاهرة حتى تؤكد الإدارة استلام المبلغ. العمولة على مقدم الخدمة فقط، والزبون لا يدفع أي شيء للتطبيق.']:
        ok(s in tx, 'com text ' + s)
    ok('رقم الحساب (' not in tx, 'account hidden before pick'); shot('com')
    page.click('[data-pick="bankak"]'); page.wait_for_timeout(200); tx = txt(); ok('رقم الحساب (بنكك)' in tx and '1111222' in tx and 'اسم بنكك' in tx, 'bankak details'); shot('com_pick')
    page.click('[data-pick="ocash"]'); page.wait_for_timeout(200); ok('سيضيفه المدير قريبًا' in txt() and page.locator('[data-cp]').count() == 0, 'empty account')
    page.click('[data-pick="ocash"]'); ok('رقم الحساب (' not in txt(), 'toggle off'); page.click('[data-pick="bankak"]'); page.click('[data-cp="1111222"]'); page.wait_for_timeout(300); ok('تم نسخ رقم الحساب (بنكك)' in toast(), 'copy account toast ' + toast())
    page.evaluate("()=>{window.__o=null;window.open=function(u){window.__o=u}}"); page.click('#pvWa'); u = page.evaluate('window.__o')
    ok(u and u.startswith('https://wa.me/249912345678?text=') and 'عمولة 25,000 جنيه عن 2 خدمات مكتملة' in __import__('urllib.parse', fromlist=['x']).unquote(u) and 'أنا محمد أحمد عثمان حسن' in __import__('urllib.parse', fromlist=['x']).unquote(u), 'wa url ' + str(u))
    pv(com={'due': [{'service': 'سباكة', 'ts': 1700000000000, 'amount': 10000}], 'total': 10000, 'amount': 10000, 'text': 'عمولتك {amount}', 'account_no': '', 'account_name': '', 'whatsapp': '', 'methods': []}); nav('/commission', 800); tx = txt()
    ok('عمولتك 10,000' in tx and 'رقم الحساب' in tx and 'سيضيفه المدير قريبًا' in tx and 'رقم واتساب الإدارة لم يُضف بعد.' in tx and page.is_disabled('#pvWa') and 'عدد الخدمات المستحقة' not in tx, 'com single/no methods'); shot('com_plain')
    pv(com={'due': [], 'methods': []}); nav('/commission', 800); ok('لا توجد عمولة مستحقة' in txt() and 'استلمت الإدارة عمولتك. شكرًا لالتزامك!' in txt(), 'com none'); shot('com_none')
    pv(com=None, com_err=True); nav('/commission'); ok(page.query_selector('[data-retry]') is not None, 'com error'); pv(com_err=False)
    # ===== الرسائل =====
    pv(reset=True, pv_me={}); nav('/notifications', 900); ok(txt('#barTitle') == 'الرسائل', 'notif title'); tx = txt()
    for s in ['طلب جديد', 'مبروك الشارة الخضراء', 'انخفضت شارتك', 'رسالة من الإدارة', 'قبل 2 دقيقة', 'قبل 3 ساعة', 'قبل 2 يوم']: ok(s in tx, 'notif text ' + s)
    ok(page.locator('.pv-n.un').count() == 3 and page.locator('.pv-n .tt em').count() == 3, 'unread count'); ok(page.locator('.pv-n.dn').count() == 1, 'down red'); ok(page.is_visible('#barActions [data-b="all"]') and page.is_visible('#barActions [data-b="sel"]'), 'bar actions'); ok(not page.is_visible('#barBell'), 'no bell')
    ok(page.locator('.pv-n img[src*="badge-green"]').count() == 1 and page.locator('.pv-n img[src*="badge-blue"]').count() == 1, 'badge imgs'); shot('notifs')
    c = calls('provider_notifications'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1'}, 'notifs args'); ok(calls('provider_notif_count'), 'refreshUnread')
    page.click('[data-n="n1"]'); page.wait_for_timeout(500)
    c = calls('notif_mark_read'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_ids': ['n1']}, 'mark read args %s' % (c[-1:],)); ok(hashv() == '#/dash', 'request kind -> dash ' + hashv())
    nav('/notifications', 700); page.click('[data-n="n4"]'); page.wait_for_timeout(600); ok(hashv() == '#/notification/n4', 'long msg -> detail ' + hashv()); ok(txt('#barTitle') == 'الرسالة', 'detail title')
    tx = txt(); ok('رسالة من الإدارة' in tx and 'example.com/page' in tx and page.query_selector('a[href="https://example.com/page"]') is not None, 'detail text+link'); ok(page.query_selector('a[href^="http://"]') is None, 'no http links'); shot('detail')
    ok(re_date(tx), 'detail date format')
    nav('/notifications', 600); page.click('[data-n="n5"]'); page.wait_for_timeout(500); ok(hashv() == '#/notification/n5', 'promo -> detail'); tx = txt()
    ok('اضغط للانتقال' in tx and page.locator('.pcard').count() == 2 and page.query_selector('a.pcard[href^="http://"]') is None and 'فيسبوك' in tx and 'حسابنا' in tx, 'promo cards (https only) ' + str(page.locator('.pcard').count())); shot('detail_promo')
    page.click('.pcards-t', timeout=2000)
    nav('/notifications', 600); page.click('[data-n="n8"]'); page.wait_for_timeout(500); ok(hashv() == '#/notification/n8' and 'فتح القسم' in txt(), 'completed detail + target'); page.click('text=فتح القسم'); page.wait_for_timeout(400); ok(hashv() == '#/dash', 'target nav')
    page.evaluate("SQ.meta.cfg.update_url='https://play.google.com/store/apps/details?id=x'"); nav('/notifications', 600); page.click('[data-n="n7"]'); page.wait_for_timeout(500); ok('تحديث الآن' in txt() and page.query_selector('a[href^="https://play.google.com"]'), 'update btn'); shot('detail_update')
    nav('/notifications', 600); page.click('[data-n="n6"]'); page.wait_for_timeout(500); ok(hashv() == '#/commission', 'commission direct'); 
    # تحديد وحذف
    nav('/notifications', 700); page.click('[data-b="all"]'); page.wait_for_timeout(400); c = calls('notif_mark_read'); ok(c[-1] == {'p_id': PID, 'p_token': 'ptok1'}, 'read all args %s' % (c[-1],)); ok(page.locator('.pv-n.un').count() == 0 and not page.query_selector('[data-b="all"]'), 'all read')
    page.click('[data-b="sel"]'); page.wait_for_timeout(200); ok('حدد الرسائل' in txt('#barTitle'), 'select mode title'); page.click('[data-n="n1"]'); page.click('[data-n="n2"]'); ok(txt('#barTitle') == 'تم تحديد 2' and hashv() == '#/notifications', 'select 2'); shot('notifs_select')
    page.click('[data-b="selall"]'); ok(txt('#barTitle') == 'تم تحديد 8', 'select all'); page.click('[data-b="selall"]'); ok(txt('#barTitle') == 'حدد الرسائل', 'deselect all')
    page.click('[data-n="n1"]'); page.click('[data-n="n2"]'); page.click('[data-b="del"]'); page.wait_for_timeout(200); ok('سيتم حذف 2 رسالة. لا يمكن التراجع.' in txt('.dlg') and 'حذف الرسائل' in txt('.dlg'), 'delete dlg'); page.click('.dlg [data-a="0"]'); ok(page.locator('.pv-n').count() == 8, 'cancel delete')
    page.click('[data-b="del"]'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(700); c = calls('delete_notifications'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_ids': ['n1', 'n2']}, 'delete args %s' % (c[-1:],)); ok(page.locator('.pv-n').count() == 6 and 'تم الحذف' in toast(), 'deleted'); ok(not page.query_selector('input[type=checkbox]'), 'exit select')
    page.click('[data-b="sel"]'); page.click('[data-b="selall"]'); page.click('[data-b="del"]'); ok('سيتم حذف كل الرسائل المعروضة (6). لا يمكن التراجع.' in txt('.dlg'), 'delete all text'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(700); ok('لا توجد رسائل حتى الآن. ستصلك هنا الطلبات والتقييمات ورسائل الإدارة' in txt(), 'empty'); shot('notifs_empty')
    pv(notifs=[{'id': 'z', 'kind': 'x', 'title': '<b>x</b>', 'body': '<img src=x onerror=alert(1)>', 'ts': 1, 'unread': False}]); nav('/notifications', 600); ok(page.query_selector('.pv-n img[src="x"]') is None and '<b>x</b>' in txt(), 'escaping')
    pv(notif_err=True); nav('/notifications'); ok(page.query_selector('[data-retry]') is not None, 'notif error')
    pv(notif_err=False, notifs=None)
    # فتح مباشر لتفاصيل بدون كاش
    pv(reset=True, pv_me={}); nav('/notifications', 500); page.reload(); page.wait_for_selector('#boot', state='detached'); nav('/notification/n4', 800); ok('رسالة من الإدارة' in txt(), 'detail direct load'); nav('/notification/zzz', 800); ok('الرسالة غير موجودة' in txt(), 'detail missing')
    # ===== تغيير الاسم =====
    pv(reset=True, pv_me={}); nav('/name-change', 800); ok(txt('#barTitle') == 'طلب تغيير الاسم', 'nc title'); tx = txt(); ok('اسمك الحالي: محمد أحمد عثمان حسن' in tx and 'الاسم الجديد (رباعي)' in tx and 'سبب طلب التغيير' in tx and 'إرسال' in tx, 'nc texts'); shot('nc')
    page.click('#ncGo'); ok('اكتب الاسم الجديد رباعيًا كاملًا (أربع كلمات)' in toast(), 'nc v1'); page.fill('#ncN', 'محمد أحمد عثمان حسن'); page.click('#ncGo'); ok('الاسم الجديد مطابق لاسمك الحالي' in toast(), 'nc v2')
    page.fill('#ncN', 'محمد أحمد عثمان علي'); page.click('#ncGo'); ok('اشرح سبب طلب التغيير' in toast(), 'nc v3'); page.fill('#ncW', 'خطأ إملائي'); ok('11/500' in txt() or '10/500' in txt(), 'counter')
    pv(nc_err=True); page.click('#ncGo'); page.wait_for_timeout(500); ok('same_name' not in toast() and 'الاسم الجديد مطابق لاسمك الحالي' in toast(), 'nc err toast ' + toast()); ok(page.input_value('#ncN') == 'محمد أحمد عثمان علي', 'inputs kept')
    pv(nc_err=False); page.click('#ncGo'); page.wait_for_timeout(500); c = calls('request_name_change'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_new_name': 'محمد أحمد عثمان علي', 'p_reason': 'خطأ إملائي'}, 'nc args %s' % (c[-1:],))
    ok('تم إرسال النموذج بنجاح' in txt('.dlg') and 'سيتم الرد عليك في غضون 24 ساعة، وتصلك النتيجة في صندوق الرسائل.' in txt('.dlg'), 'nc success dlg'); shot('nc_ok'); page.click('.dlg [data-a="0"]'); page.wait_for_timeout(500); ok(hashv() != '#/name-change', 'back after nc ' + hashv())
    nav('/name-change', 800); tx = txt(); ok('طلبك لتغيير الاسم إلى «محمد أحمد عثمان علي» قيد المراجعة. سيتم الرد عليك في غضون 24 ساعة.' in tx and 'يوجد طلب قيد المراجعة' in tx and page.is_disabled('#ncGo') and page.is_disabled('#ncN'), 'nc pending'); shot('nc_pending')
    pv(namechg={'status': 'accepted', 'new_name': 'س ص ع ق', 'admin_note': 'تمت الموافقة'}); nav('/name-change', 800); ok('تم قبول آخر طلب لتغيير اسمك إلى «س ص ع ق».\nتمت الموافقة' in txt().replace('\n\n', '\n') or ('تم قبول آخر طلب' in txt() and 'تمت الموافقة' in txt()), 'nc accepted'); shot('nc_acc')
    pv(namechg={'status': 'rejected', 'new_name': 'س ص ع ق', 'admin_note': ''}); nav('/name-change', 800); ok('لم يُقبل آخر طلب لتغيير الاسم إلى «س ص ع ق».' in txt() and not page.is_disabled('#ncGo'), 'nc rejected'); shot('nc_rej')
    # غير مسجّل
    page.evaluate("()=>SQ.store.signOut()"); nav('/dash', 700); ok(hashv() == '#/login', 'dash needs login'); nav('/notifications', 700); ok(hashv() == '#/login', 'notifs needs login')
def re_date(tx):
    import re; return re.search(r'\d{4}/\d{2}/\d{2}\s+\d{2}:\d{2}', tx) is not None
_, errs = run(t)
# أخطاء HTTP المتوقعة من محاكاة الأخطاء (429/500/403/400) وملفات مساعدين آخرين غير موجودة بعد (404) لا تُحتسب
for e in errs:
    if 'Failed to load resource' in e: continue
    print('ERR', e); FAILS.append(e)
print('ALL OK' if not FAILS else 'FAILS: %d' % len(FAILS))
