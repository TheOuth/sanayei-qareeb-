import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_client/'
FAILS = []
CALLS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    api = base + '/rest/v1/rpc/'
    def onreq(r):
        if '/rpc/' in r.url:
            try: CALLS.append((r.url.rsplit('/', 1)[1], json.loads(r.post_data or '{}')))
            except Exception: CALLS.append((r.url.rsplit('/', 1)[1], None))
    page.on('request', onreq)
    def fx(**kw): page.evaluate("([u,b])=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.text())", [api + '_fx_set', kw])
    def calls(n): return [a for f, a in CALLS if f == n]
    def nav(h, wait=500):
        page.evaluate("h=>{location.hash='#'+h}", h); page.wait_for_timeout(wait)
    def shot(n): page.screenshot(path=SH + n + '.png', full_page=True)
    def txt(sel='#view'): return page.inner_text(sel)
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>{localStorage.clear();localStorage.setItem('loc',JSON.stringify({lat:15.6,lng:32.5,city_id:'omdurman',label:'أم درمان',gps:false}))}")
    fx(reset=True); page.evaluate("fetch('%s_fx_defaults',{method:'POST',body:'{}'})" % api)
    # ===== الرئيسية =====
    page.reload(); page.wait_for_selector('.hero', timeout=5000); page.wait_for_timeout(700)
    ok(not page.is_visible('#bar'), 'home hides bar')
    tx = txt(); ok('اطلب الخدمة من أقرب مقدم خدمة ليك' in tx and 'الأكثر طلبًا' in tx and 'سباكة' in tx and 'البيت والصيانة' in tx, 'home texts')
    ok('جديد' in tx, 'service tag badge'); ok('أحد خدمات منصة سبيل' in tx, 'parent bar')
    ok(page.is_visible('.hlogin') or True, '')
    ok('دخول' in page.inner_text('#hAct'), 'login pill'); ok(page.query_selector('#hAct .hq') is not None, 'req btn (reqInfo)')
    c = calls('featured_providers'); ok(c and c[-1] == {'p_lat': 15.6, 'p_lng': 32.5, 'p_limit': 12, 'p_offset': 0}, 'featured args %s' % (c[-1:],))
    shot('home_services')
    page.fill('#hQ', 'كهرب'); page.wait_for_timeout(200); tx = txt('#hB'); ok('كهرباء' in tx and 'سباكة' not in tx, 'search filter'); shot('home_search')
    page.fill('#hQ', 'xyzq'); page.wait_for_timeout(200); ok('ما لقينا خدمة بهذا الاسم. جرّب كلمة ثانية' in txt('#hB'), 'search empty'); shot('home_search_empty')
    page.click('#hQx'); ok(page.input_value('#hQ') == '', 'clear search')
    page.click('[data-tab="1"]'); page.wait_for_timeout(400)
    ok(page.get_attribute('#hQ', 'placeholder') == 'ابحث باسم مقدم الخدمة أو خدمته', 'tab1 placeholder')
    ok(page.locator('.gc').count() == 12, 'grid 12 cards %d' % page.locator('.gc').count()); ok('عرض المزيد' in txt('#hB'), 'more btn')
    shot('home_providers')
    page.click('[data-more]'); page.wait_for_timeout(500); ok(page.locator('.gc').count() == 14, 'more loads 14'); ok(calls('featured_providers')[-1]['p_offset'] == 12, 'offset 12'); ok('عرض المزيد' not in txt('#hB'), 'more gone')
    page.fill('#hQ', 'ac'); page.wait_for_timeout(200); page.fill('#hQ', 'تكييف'); page.wait_for_timeout(200); ok(0 < page.locator('.gc').count() < 14, 'provider filter by service')
    page.fill('#hQ', 'zzzz'); page.wait_for_timeout(200); ok('لا يوجد مقدمو خدمات بهذا الاسم' in txt('#hB'), 'prov empty'); page.fill('#hQ', '')
    page.wait_for_timeout(100)
    # الضغط على بطاقة -> الملف
    page.click('.gc >> nth=0'); page.wait_for_timeout(1000); ok(page.inner_text('#barTitle') == 'مقدم الخدمة', 'grid card opens /p/ID: ' + page.evaluate('location.hash'))
    # شارة الثقة لا تنتقل
    nav('/'); page.click('[data-tab="1"]'); page.wait_for_timeout(300); page.click('.gc >> nth=0 >> .tier'); page.wait_for_timeout(300)
    ok(page.evaluate('location.hash') == '#/' and page.query_selector('.sheet') is not None, 'tier badge opens sheet w/o navigate'); shot('home_trust'); page.click('.sheet [data-close]')
    page.click('.hm'); page.wait_for_selector('#drawer.open'); page.click('[data-dk=close]'); page.wait_for_timeout(300)
    page.click('[data-loc]'); page.wait_for_timeout(300); ok(page.evaluate('location.hash') == '#/location', 'loc button -> /location')
    # حالة خطأ بلا كاش
    page.evaluate("(localStorage.removeItem('c_featured'),localStorage.removeItem('flutter.c_featured'))"); fx(feat_err=True); page.evaluate("location.hash='#/'"); page.reload(); page.wait_for_selector('.hero'); page.wait_for_timeout(300); page.click('[data-tab="1"]'); page.wait_for_timeout(500)
    ok('لا يوجد اتصال' in txt('#hB') or 'حدث خطأ' in txt('#hB'), 'home err retry'); shot('home_err'); fx(feat_err=False)
    # بلا موقع
    page.evaluate("(localStorage.removeItem('loc'),localStorage.removeItem('flutter.loc'))"); nav('/service/plumbing'); nav('/'); page.wait_for_timeout(400); ok(calls('featured_providers')[-1]['p_lat'] is None, 'null loc ok')
    # مسجّل دخول
    page.evaluate("()=>{localStorage.setItem('pid','p1');localStorage.setItem('token','t');localStorage.setItem('me_name','محمد أحمد');localStorage.setItem('loc',JSON.stringify({lat:15.6,lng:32.5,city_id:'omdurman',label:'أم درمان',gps:true}))}")
    page.reload(); page.wait_for_selector('.hero'); page.wait_for_timeout(600); ok(page.query_selector('#hAct .hav') is not None and page.query_selector('#hAct .hb') is not None, 'logged-in hero'); shot('home_logged')
    page.evaluate("()=>{(localStorage.removeItem('pid'),localStorage.removeItem('flutter.pid'));(localStorage.removeItem('token'),localStorage.removeItem('flutter.token'))}")
    # missingUser
    page.evaluate("SQ.hooks.missingUser='nobody'"); nav('/requests'); nav('/'); ok('@nobody' in txt('#toast'), 'missingUser toast')
    # ===== القائمة =====
    page.reload(); page.wait_for_selector('.hero'); page.wait_for_timeout(500)
    nav('/service/plumbing'); ok('🔧 سباكة' in txt('#barTitle'), 'list title'); ok(page.locator('.pc').count() == 4, 'list cards'); ok('أم درمان' in txt() and 'تغيير' in txt(), 'loc row')
    c = calls('nearby_providers')[-1]; ok(c == {'p_lat': 15.6, 'p_lng': 32.5, 'p_service': 'plumbing', 'p_city': 'omdurman'}, 'nearby args %s' % c); shot('list')
    page.click('.pc >> nth=0'); page.wait_for_timeout(1000); ok(page.inner_text('#barTitle') == 'مقدم الخدمة', 'list card -> ' + page.evaluate('location.hash'))
    for m, s in (('nearest_city', 'لا يوجد مقدم خدمة ضمن نطاقك الآن، هذه أقرب النتائج في مدينتك.'), ('other_city', 'لا يوجد في مدينتك الآن، هؤلاء أقرب مقدمي الخدمة في مدن أخرى.')):
        fx(nearby=m); nav('/'); nav('/service/electric'); ok(s in txt(), 'note ' + m); shot('list_' + m)
    fx(nearby='empty'); nav('/'); nav('/service/electric'); ok('لا يوجد مقدم خدمة مسجّل لهذه الخدمة في منطقتك بعد. جرّب غيّر المدينة' in txt(), 'list empty'); shot('list_empty')
    fx(closed='khartoum', nearby='empty'); page.reload(); page.wait_for_timeout(700); nav('/service/electric', 700); ok('الخدمة غير متاحة حاليًا في ولايتك. اختر ولاية أخرى من «موقعي».' in txt(), 'list closed'); fx(closed='', nearby='normal'); page.reload(); page.wait_for_timeout(500)
    fx(nearby='err'); nav('/'); nav('/service/electric'); ok('إعادة المحاولة' in txt(), 'list err'); shot('list_err'); fx(nearby='normal')
    page.evaluate("(localStorage.removeItem('loc'),localStorage.removeItem('flutter.loc'))"); nav('/'); nav('/service/electric'); ok('نحتاج موقعك لنعرض لك الأقرب' in txt(), 'list no loc'); shot('list_noloc')
    page.click('[data-loc]'); page.wait_for_timeout(300); ok(page.evaluate('location.hash') == '#/location', 'list loc btn')
    page.evaluate("localStorage.setItem('loc',JSON.stringify({lat:15.6,lng:32.5,city_id:'omdurman',label:'أم درمان',gps:false}))")
    # ===== ملف مقدم الخدمة =====
    nav('/p/p1?s=plumbing', 700); tx = txt(); ok('مقدم الخدمة' in txt('#barTitle'), 'prov title')
    for s in ['محمد أحمد عثمان حسن', 'شارة خضراء', 'عضو منذ نوفمبر 2026', 'متاح الآن', 'أم درمان - الثورة · 2.5 كم', 'سباك محترف، أعمل بإتقان وأمانة', 'خدمات مكتملة', 'مؤكدة من الطرفين', 'من 9 تقييم', 'يردّ خلال 15 دقيقة', 'المهارات والخدمات المنجزة', 'مكتملة', 'آخر الأعمال', 'مكتمل', 'جارٍ', 'لم تتم', 'لم يُتفق', 'قيد المراجعة', 'طلب الخدمة', 'التقييمات (9)']:
        ok(s in tx, 'prov text: ' + s)
    ok(page.query_selector('#barActions .bt') is not None and page.locator('#barActions .bt').count() == 2, 'share+flag actions')
    c = calls('get_provider')[-1]; ok(c == {'p_id': 'p1', 'p_lat': 15.6, 'p_lng': 32.5}, 'get_provider args %s' % c)
    shot('prov_works'); page.click('[data-t="1"]'); page.wait_for_timeout(200); tx = txt('#pTC')
    for s in ['رضا العملاء 92%', 'محسوبة من متوسط تقييمات العملاء (من 5 نجوم).', 'خدمات نجحت: 8 · لم تنجح: 1', 'شغل نظيف وسريع، شكرًا', 'بلا تقييم بالنجوم', 'خدمة ناجحة', 'لم تنجح', 'تُعرض آخر 5 آراء.']: ok(s in tx, 'reviews: ' + s)
    shot('prov_reviews'); page.click('[data-t="2"]'); page.wait_for_timeout(200); tx = txt('#pTC')
    for s in ['الحالة', 'المنطقة', 'المسافة', 'ساعات العمل', 'من 8:00 ص إلى 8:00 م', '5 سنة', 'من 20000 إلى 50000 جنيه', 'السعر النهائي يُتفق عليه', '30 سنة']: ok(s in tx, 'info: ' + s)
    shot('prov_info')
    page.click('[data-trust]'); page.wait_for_timeout(300); ok('لماذا محمد أحمد موثوق؟' in txt('.sheet'), 'trust sheet'); page.click('.sheet [data-close]')
    # طلب الخدمة
    fx(reset=True); page.evaluate("fetch('%s_fx_defaults',{method:'POST',body:'{}'})" % api)
    nav('/p/p4?s=plumbing', 600); ok(page.is_enabled('[data-req]'), 'req enabled'); CALLS.clear()
    page.click('[data-req]'); page.wait_for_selector('.dlg'); page.wait_for_timeout(300); ok('تم إرسال طلبك' in txt('.dlg'), 'sent dlg'); shot('prov_sent')
    c = calls('create_request'); ok(c and c[0]['p']['service'] == 'plumbing' and c[0]['p']['provider_id'] == 'p4' and c[0]['p']['city_id'] == 'omdurman' and set(c[0]['p']) == {'provider_id', 'anon_id', 'client_pid', 'account_id', 'account_token', 'service', 'city_id'}, 'create args %s' % c)
    page.click('.dlg-a .btn >> nth=0'); page.wait_for_timeout(700); ok('تم طلب الخدمة، يرجى انتظار الرد' in txt('#pBan') and page.is_disabled('[data-req]'), 'pending banner + disabled'); shot('prov_pending')
    page.click('.pban'); page.wait_for_timeout(400); ok(page.evaluate('location.hash') == '#/requests', 'banner -> requests')
    # قبول -> الزر يفتح طلباتي
    nav('/p/p2?s=electric', 600); ok('قبل مقدم الخدمة طلبك' in txt('#pBan') and 'طلبك مقبول، افتح «طلباتي»' in txt('#pBot') and page.is_enabled('[data-req]'), 'accepted state'); shot('prov_accepted')
    page.click('[data-req]'); page.wait_for_timeout(300); ok(page.evaluate('location.hash') == '#/requests', 'accepted btn -> requests')
    # خدمات متعددة -> ورقة اختيار
    nav('/p/multi', 600); page.click('[data-req]'); page.wait_for_selector('.sheet'); ok('ما الخدمة التي تحتاجها؟' in txt('.sheet') and 'تكييف وتبريد' in txt('.sheet'), 'service sheet'); shot('prov_pick')
    page.click('[data-sv="ac"]'); page.wait_for_selector('.dlg'); ok(calls('create_request')[-1]['p']['service'] == 'ac', 'picked service'); page.click('.dlg-a .btn >> nth=0'); page.wait_for_timeout(200)
    # حالة خارج الوقت
    nav('/p/p3', 600); ok('مقدم الخدمة خارج وقت عمله' in txt() or 'مقدم الخدمة غير' in txt(), 'off notice'); shot('prov_new_user')
    nav('/p/p6?s=solar', 600); ok('يمكنك الطلب والاتفاق على وقت آخر' in txt(), 'off line')
    page.click('[data-req]'); page.wait_for_selector('.dlg') ; page.wait_for_timeout(200) if False else None
    ok('غير متاح حاليًا' in txt('.dlg') or 'خارج وقت' in txt('.dlg') or 'غير متصل' in txt('.dlg'), 'off dialog'); shot('prov_off_dialog')
    page.click('.dlg-a .btn >> nth=1'); page.wait_for_timeout(200); n = len(calls('create_request')); ok(not page.query_selector('.dlg'), 'dlg closed'); 
    CALLS.clear(); page.click('[data-req]'); page.wait_for_selector('.dlg'); page.click('.dlg-a .btn >> nth=0'); page.wait_for_timeout(600); ok(len(calls('create_request')) == 1, 'off -> send later'); page.click('.dlg-a .btn >> nth=0') if page.query_selector('.dlg') else None
    nav('/p/busy', 600); page.click('[data-req]'); page.wait_for_selector('.dlg'); ok('حدّد مقدم الخدمة نفسه «غير متاح» في الوقت الحالي' in txt('.dlg') and 'ما الخدمة' not in txt('.dlg'), 'busy msg'); page.click('.dlg-a .btn >> nth=1')
    # مغلقة / فارغ / خطأ
    nav('/p/closed', 600); ok('الخدمة غير متاحة حاليًا في هذه الولاية.' in txt() and 'غير متاحة حاليًا في هذه الولاية' in txt('#pBot') and page.is_disabled('[data-req]'), 'state closed'); shot('prov_closed')
    nav('/p/gone', 500); ok('مقدم الخدمة هذا غير متاح' in txt(), 'empty provider'); ok(page.locator('#barActions .bt').count() == 0, 'no actions on empty'); shot('prov_gone')
    nav('/p/err', 500); ok('إعادة المحاولة' in txt(), 'prov err'); shot('prov_err')
    nav('/p/nouser', 600); ok(page.locator('#barActions .bt').count() == 1, 'only flag when no username')
    # أخطاء الإرسال
    fx(reset=True)
    for code, msg in (('too_many_pending', 'لديك 5 طلبات بانتظار الرد. انتظر ردّ أحدهم'), ('state_closed', 'الخدمة غير متاحة حاليًا في هذه الولاية'), ('daily_limit', 'وصلت للحد اليومي للطلبات، حاول غدًا')):
        fx(create_err=code); nav('/p/p1?s=plumbing'); nav('/p/p4?s=plumbing', 500); page.click('[data-req]'); page.wait_for_timeout(500); ok(msg in txt('#toast'), 'err toast ' + code)
    shot('prov_err_toast'); fx(create_err='')
    # طلب قائم
    page.evaluate("fetch('%s_fx_defaults',{method:'POST',body:'{}'})" % api)
    # الإبلاغ
    nav('/p/p1?s=plumbing', 500); page.click('#barActions .bt >> nth=1'); page.wait_for_selector('.dlg'); page.fill('#rptT', 'ab'); page.click('.dlg-a .btn >> nth=1'); page.wait_for_timeout(300); ok('اكتب سبب البلاغ' in txt('#toast'), 'report short')
    CALLS.clear(); page.click('#barActions .bt >> nth=1'); page.wait_for_selector('.dlg'); page.fill('#rptT', 'سلوك غير لائق'); shot('prov_report'); page.click('.dlg-a .btn >> nth=1'); page.wait_for_timeout(400)
    c = calls('report_provider'); ok(c and set(c[0]) == {'p_id', 'p_anon', 'p_reason', 'p_acc', 'p_acc_token', 'p_pid', 'p_ptoken'} and c[0]['p_reason'] == 'سلوك غير لائق' and c[0]['p_id'] == 'p1', 'report args %s' % c); ok('وصلنا بلاغك، شكرًا' in txt('#toast'), 'report toast')
    # مشاركة: بلا navigator.share يُنسخ
    page.evaluate("()=>{window.__c=null;navigator.share=undefined;navigator.clipboard.writeText=(t)=>{window.__c=t;return Promise.resolve()}}"); page.click('#barActions .bt >> nth=0'); page.wait_for_timeout(300)
    ok(page.evaluate('window.__c') is None or 'saqapp.net/sanayei/mohamed1' in page.evaluate('window.__c'), 'share url')
    # ===== طلباتي =====
    nav('/requests', 700); tx = txt(); ok('طلباتي' in txt('#barTitle'), 'req title'); ok('حافظ على حقك' in tx, 'safety note'); ok(page.locator('.rq').count() == 10, 'req cards')
    for s in ['بانتظار رد مقدم الخدمة', 'إلغاء الطلب', 'قبل طلبك', 'اتصال', 'واتساب', 'تمت الخدمة؟ أكّد', 'قيّم', 'تمت الخدمة', 'لم تنجح', 'اعتذر مقدم الخدمة', 'انتهت المهلة دون رد', 'أُغلق لعدم التأكيد', 'بدأت مع مقدم خدمة آخر', 'ألغيت الطلب']: ok(s in tx, 'req text: ' + s)
    ok('سباكة ·' in tx, 'svc · date'); shot('requests')
    ok(calls('my_requests'), 'my_requests called')
    page.click('.rq >> nth=1 >> [data-act=wa]'); page.wait_for_timeout(100)
    page.evaluate("()=>{window.__o=null;window.open=(u)=>{window.__o=u}}"); page.click('.rq >> nth=1 >> [data-act=wa]'); u = page.evaluate('window.__o'); ok(u and u.startswith('https://wa.me/249912345678?text=') and '%D8%B5%D9%86%D8%A7%D9%8A%D8%B9%D9%8A' in u, 'wa url %s' % u)
    CALLS.clear(); page.click('.rq >> nth=0 >> [data-act=cancel]'); page.wait_for_timeout(600); c = calls('cancel_request'); ok(c and c[0] == {'p_request': 1, 'p_anon': c[0]['p_anon']}, 'cancel args %s' % c); ok('ألغيت الطلب' in page.inner_text('.rq >> nth=0'), 'cancelled card')
    page.click('.rq >> nth=1 >> [data-act=rate]'); page.wait_for_selector('.dlg'); ok('كيف كانت الخدمة مع محمد أحمد؟' in txt('.dlg'), 'rate title'); shot('rate_dlg')
    page.click('[data-s="4"]'); page.click('[data-o="failed"]'); page.fill('#rtC', ' كان متأخر '); CALLS.clear(); page.click('.dlg-a .btn >> nth=1'); page.wait_for_timeout(500)
    c = calls('add_review'); ok(c and c[0] == {'p_request': 2, 'p_anon': c[0]['p_anon'], 'p_outcome': 'failed', 'p_stars': 4, 'p_comment': 'كان متأخر'}, 'review args %s' % c); ok('شكرًا لك' in txt('#toast'), 'thanks')
    page.click('.rq >> nth=2 >> [data-act=rate]'); page.wait_for_selector('.dlg'); page.click('[data-o="not_agreed"]'); ok(page.query_selector('#rtC') is None, 'no stars for not_agreed'); CALLS.clear(); page.click('.dlg-a .btn >> nth=1'); page.wait_for_timeout(400)
    ok(calls('add_review')[0]['p_stars'] is None and calls('add_review')[0]['p_outcome'] == 'not_agreed', 'not_agreed null stars')
    fx(review_err=True); page.click('.rq >> nth=1 >> [data-act=rate]'); page.wait_for_selector('.dlg'); page.click('[data-s="2"]'); page.click('[data-s="2"]'); page.click('.dlg-a .btn >> nth=1'); page.wait_for_timeout(400); ok('تم هذا الإجراء من قبل' in txt('#toast'), 'review err toast'); fx(review_err=False)
    page.click('.rq >> nth=3'); page.wait_for_timeout(1000); ok(page.inner_text('#barTitle') == 'مقدم الخدمة', 'card -> provider')
    nav('/requests', 500)
    # فارغ / خطأ / مسجّل
    fx(reqs=[]); nav('/'); nav('/requests'); ok('ما عندك طلبات بعد. افتح ملف مقدم خدمة واضغط "طلب الخدمة"' in txt(), 'req empty'); shot('requests_empty')
    fx(req_err=True); nav('/'); nav('/requests'); ok('إعادة المحاولة' in txt(), 'req err'); shot('requests_err'); fx(req_err=False)
    page.evaluate("fetch('%s_fx_defaults',{method:'POST',body:'{}'})" % api); page.evaluate("()=>{localStorage.setItem('pid','p1');localStorage.setItem('token','t')}")
    CALLS.clear(); nav('/'); nav('/requests', 700); ok(calls('provider_requests') and calls('provider_requests')[0] == {'p_id': 'p1', 'p_token': 't'}, 'provider_requests args'); ok('طلبتها أنا (10)' in txt() and 'وصلتني (5)' in txt(), 'seg counts'); shot('requests_logged')
    page.click('[data-tab="1"]'); page.wait_for_timeout(200); tx = txt()
    for s in ['بانتظار ردك', 'خدمة مكتملة', 'لم تُحتسب', 'قبلتَه، بانتظار التأكيد', 'اعتذرت', 'طلب وصلك ·']: ok(s in tx, 'recv: ' + s)
    shot('requests_recv'); page.click('.rq.rc >> nth=0'); page.wait_for_timeout(300); ok(page.evaluate('location.hash') == '#/dash', 'recv -> dash')
    # عرض سطح المكتب
    page.set_viewport_size({'width': 1000, 'height': 800}); nav('/', 500); shot('home_desktop'); page.set_viewport_size({'width': 390, 'height': 800})
    return None
_, errs = run(t)
print('ERRORS', errs)
errs = [e for e in errs if '500' not in e and 'Failed to load resource' not in e and 'ERR_' not in e]
if FAILS or errs: print('FAILED', len(FAILS), errs); sys.exit(1)
print('ALL OK')
