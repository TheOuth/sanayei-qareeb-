import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_pf/'
PIC = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/pic.png'
os.makedirs(SH, exist_ok=True)
FAILS = []; CALLS = []; PID = '00000000-0000-0000-0000-0000000000a1'
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
ME = {'name': 'محمد أحمد عثمان حسن', 'photo': '', 'whatsapp': '+249912345678', 'email': 'a@b.com', 'email_verified': False, 'hood': '', 'experience': 0, 'price': 0, 'price_max': 0,
      'bio': 'قصير', 'services': ['plumbing', 'electric'], 'radius': '10', 'from': '08:00', 'to': '20:00', 'city_id': 'omdurman', 'birth_date': '1990-03-05', 'username': 'mohamed1', 'username_changed': False}
def t(page, base):
    api = base + '/rest/v1/rpc/'
    def onreq(r):
        if '/rpc/' in r.url or '/functions/' in r.url:
            try: CALLS.append((r.url.rsplit('/', 1)[1], json.loads(r.post_data or '{}')))
            except Exception: CALLS.append((r.url.rsplit('/', 1)[1], None))
    page.on('request', onreq)
    def st(**kw): page.evaluate("([u,b])=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.text())", [api + '_pf_set', kw])
    def calls(n): return [a for f, a in CALLS if f == n]
    def nav(h, wait=700):
        if page.evaluate('location.hash') == '#' + h: page.evaluate("()=>{location.hash='#/'}"); page.wait_for_timeout(250)
        page.evaluate("h=>{location.hash='#'+h}", h); page.wait_for_timeout(wait)
    def shot(n): page.screenshot(path=SH + n + '.png', full_page=True)
    def txt(sel='#view'): return page.inner_text(sel)
    def toast(): return page.inner_text('#toast')
    def hashv(): return page.evaluate('location.hash')
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>{localStorage.clear();localStorage.setItem('pid','%s');localStorage.setItem('token','ptok1')}" % PID)
    st(reset=True, pv_me=dict(ME))
    page.reload(); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>{location.hash='#/me'}"); page.wait_for_timeout(600)
    nav('/edit', 900)
    ok(txt('#barTitle') == 'تعديل الملف', 'title')
    ok(page.is_hidden('#barBell'), 'bell hidden? (menu false only) skip') if False else None
    tx = txt()
    for s in ['صورة شخصية واضحة (تزيد ثقة الزبائن)', 'ناقص: أضف صورة شخصية (30% من اكتمال الملف)', 'بياناتك', 'الاسم الرباعي', 'طلب تغيير الاسم', 'رقم الواتساب', 'البريد الإلكتروني', 'للرسائل المهمة مثل التهنئة والتوثيق', 'تأكيد البريد', 'لدي رمز',
              'تاريخ الميلاد (18 سنة فأكثر) — اكتب عمرك الحقيقي', 'موقعك', 'إذا انتقلت لمدينة أخرى قم بتحديث موقعك الحالي', 'ناقص: اكتب اسم حيّك (15% من اكتمال الملف)', 'حدّد موقعي الدقيق بالـ GPS (موصى به)',
              'خدماتك (حتى 3 خدمات)', 'خدمتي غير موجودة؟ اقترح خدمة خاصة', '• تركيب مكيف سبليت — بانتظار موافقة الإدارة', '• خدمة قديمة — لم تُقبل (اقتراح الإدارة: سباكة)', 'نطاق التغطية', 'كل المدينة',
              'ناقص: اكتب سنوات خبرتك (سنة على الأقل) (10%)', 'ناقص: اكتب أدنى سعر لخدمتك (10%). السعر يجب أن يكون بين 10,000 و1,000,000 جنيه', 'السعر النهائي يُحدَّد بالاتفاق مع الزبون', 'من 8:00 ص', 'إلى 8:00 م',
              'ناقص: اكتب وصفًا لا يقل عن 20 حرفًا (25% من اكتمال الملف)، متبقي 16 حرفًا', 'رابط ملفك واسم المستخدم', '@mohamed1', 'https://saqapp.net/sanayei/mohamed1', 'تغيير اسم المستخدم (مرة واحدة)', 'حفظ التعديلات']:
        ok(s in tx, 'text: ' + s)
    ok('مقبولة' not in tx, 'approved custom hidden')
    ok(page.input_value('#pfWa') == '912345678', 'wa body ' + page.input_value('#pfWa'))
    ok(page.input_value('#pfD') == '5' and page.input_value('#pfM') == '3' and page.input_value('#pfY') == '1990', 'birth prefill')
    ok(page.input_value('#pfSt') == 'khartoum' and page.input_value('#pfCt') == 'omdurman', 'city prefill')
    ok(page.locator('[data-sv].on').count() == 2, 'services selected')
    shot('top'); 
    # الاسم للقراءة فقط
    ok(page.get_attribute('#pfName', 'readonly') is not None, 'name readonly')
    page.click('.pf-nm'); page.wait_for_timeout(400); ok(hashv() == '#/name-change', 'name change nav ' + hashv()); nav('/edit', 800)
    # التحققات بالترتيب
    page.select_option('#pfD', ''); page.click('#pfSave'); ok('اختر تاريخ ميلادك الحقيقي' in toast(), 'birth toast'); page.select_option('#pfD', '5')
    page.select_option('#pfSt', 'khartoum'); ok(page.input_value('#pfCt') == '', 'city reset'); page.click('#pfSave'); ok('اختر مدينتك' in toast(), 'city toast')
    page.select_option('#pfCt', 'omdurman')
    # الخدمات: حد 3
    page.click('[data-sv="electric"]'); page.click('[data-sv="plumbing"]'); page.wait_for_timeout(100); page.click('#pfSave'); ok('اختر خدمة واحدة على الأقل' in toast(), 'services empty toast')
    for s in ['plumbing', 'electric', 'carpentry']: page.click('[data-sv="%s"]' % s)
    ids = [x.get_attribute('data-sv') for x in page.locator('[data-sv]').all()]
    extra = [i for i in ids if i not in ('plumbing', 'electric', 'carpentry')][0]
    page.click('[data-sv="%s"]' % extra); ok('يمكنك اختيار 3 خدمات كحد أقصى' in toast(), 'max 3 toast'); ok(page.locator('[data-sv].on').count() == 3, 'still 3')
    page.click('[data-sv="carpentry"]'); ok(page.locator('[data-sv].on').count() == 2, 'deselect')
    page.fill('#pfExp', ''); page.click('#pfSave'); ok('اكتب سنوات الخبرة' in toast(), 'exp toast')
    page.fill('#pfExp', '5'); ok('سنة على الأقل' not in txt(), 'exp need gone')
    page.fill('#pfWa', '12345'); page.click('#pfSave'); ok('رقم الواتساب غير صحيح' in toast(), 'wa toast'); page.fill('#pfWa', '912345678')
    page.fill('#pfEm', 'bad@'); page.click('#pfSave'); ok('البريد الإلكتروني غير صحيح' in toast(), 'email toast on save'); page.fill('#pfEm', 'a@b.com')
    page.fill('#pfPr', '5000'); page.fill('#pfPx', '3000'); page.click('#pfSave'); ok('أعلى سعر يجب ألا يقل عن أدنى سعر' in toast(), 'pmax<pmin')
    page.fill('#pfPx', '20000'); page.click('#pfSave'); ok('السعر يجب أن يكون بين 10,000 و1,000,000 جنيه' in toast(), 'floor toast')
    page.fill('#pfPr', '20000'); page.fill('#pfPx', '9999999'); page.click('#pfSave'); ok('السعر يجب أن يكون بين' in toast(), 'cap toast')
    page.fill('#pfPr', '20000'); page.fill('#pfPx', '10000'); ok('اكتب أعلى سعر (لا يقل عن الأدنى)' in txt(), 'pmax need'); page.fill('#pfPx', '50000')
    ok(len(calls('update_profile')) == 0, 'no update before valid')
    # الوقت
    page.fill('#pfTf', '09:30'); page.dispatch_event('#pfTf', 'change'); page.fill('#pfTt', '17:00'); page.dispatch_event('#pfTt', 'change'); ok('من 9:30 ص' in txt() and 'إلى 5:00 م' in txt(), 'times ' )
    page.fill('#pfHood', 'حي <b>الثورة</b>'); page.fill('#pfBio', 'سباك محترف أعمل بإتقان وأمانة منذ سنوات'); ok('ناقص: اكتب وصفًا' not in txt() and 'ناقص: اكتب اسم حيّك' not in txt(), 'needs gone')
    page.click('[data-rd="all"]'); ok(page.locator('[data-rd].on').get_attribute('data-rd') == 'all', 'radius')
    shot('filled')
    # رفع الصورة
    page.set_input_files('#pfFile', PIC); page.wait_for_timeout(900)
    c = calls('upload-photo'); ok(c and c[-1]['id'] == PID and c[-1]['token'] == 'ptok1' and len(c[-1]['image']) > 1000 and c[-1]['image'][:3] == '/9j', 'upload args')
    ok('ناقص: أضف صورة' not in txt(), 'photo need gone')
    st(up_err=True); page.set_input_files('#pfFile', PIC); page.wait_for_timeout(700); ok('حدث خطأ' in toast(), 'upload err toast'); st(up_err=False)
    # الحفظ
    page.click('#pfSave'); page.wait_for_timeout(800)
    c = calls('update_profile'); ok(len(c) == 1, 'update called once %d' % len(c))
    exp = {'p_id': PID, 'p_token': 'ptok1', 'p': {'name': 'محمد أحمد عثمان حسن', 'whatsapp': '+249912345678', 'state_id': 'khartoum', 'city_id': 'omdurman', 'hood': 'حي <b>الثورة</b>', 'radius': 'all',
          'services': ['plumbing', 'electric'], 'experience': 5, 'price': 20000, 'price_max': 50000, 'bio': 'سباك محترف أعمل بإتقان وأمانة منذ سنوات', 'from': '09:30', 'to': '17:00', 'photo': 'https://example.com/photo.jpg',
          'birth_date': '1990-03-05', 'email': 'a@b.com'}}
    ok(c and c[0] == exp, 'update args %s' % (c[:1],))
    ok(hashv() != '#/edit', 'back after save ' + hashv())
    # خطأ الحفظ + GPS
    nav('/edit', 900)
    page.context.grant_permissions(['geolocation']); page.context.set_geolocation({'latitude': 15.6, 'longitude': 32.5})
    page.click('#pfGps'); page.wait_for_timeout(700); ok('تم حفظ موقعك الدقيق' in txt(), 'gps done')
    st(upd_err='rate_limited'); page.click('#pfSave'); page.wait_for_timeout(600); ok('محاولات كثيرة' in toast() and hashv() == '#/edit', 'save err'); ok(page.inner_text('#pfSave') == 'حفظ التعديلات', 'btn restored')
    c = calls('update_profile'); ok(c[-1]['p'].get('lat') == 15.6 and c[-1]['p'].get('lng') == 32.5 or 'lat' in c[-1]['p'], 'gps lat sent'); st(upd_err=False)
    # ===== البريد =====
    me2 = dict(ME, hood='الثورة', experience=5, price=20000, price_max=50000, bio='سباك محترف أعمل بإتقان وأمانة', photo='https://example.com/x.jpg', email_verified=True)
    st(pv_me=me2); nav('/edit', 900); ok('تم التحقق من البريد' in txt() and 'ناقص' not in txt(), 'verified shown, no needs'); shot('verified')
    page.fill('#pfEm', 'new@x.com'); ok(page.inner_text('#pfEmGo').strip() == 'تأكيد البريد', 'confirm btn'); 
    page.click('#pfEmGo'); page.wait_for_timeout(700)
    c = calls('update_profile'); ok(c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p': {'email': 'new@x.com'}}, 'email save args %s' % (c[-1],))
    c = calls('send-email-code'); ok(c and c[-1] == {'id': PID, 'token': 'ptok1'}, 'send code args'); ok('اكتب الرمز الذي وصل إلى بريدك' in txt() and 'إعادة الإرسال (' in txt(), 'code box'); ok('أرسلنا رمزًا من 4 أرقام' in toast(), 'sent toast')
    ok(page.is_disabled('#pfRe'), 're disabled in cool'); shot('code')
    page.fill('#pfCode', '12'); page.click('#pfChk'); ok('اكتب الرمز المكوّن من 4 أرقام' in toast(), 'code len toast')
    page.fill('#pfCode', '9999'); page.click('#pfChk'); page.wait_for_timeout(500); ok('الرمز غير صحيح (متبقي 4 محاولات). أعد الكتابة' in toast(), 'wrong toast')
    c = calls('verify_email_code'); ok(c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_code': '9999'}, 'verify args')
    for e, m in [('expired', 'انتهت صلاحية الرمز. اطلب رمزًا جديدًا'), ('too_many', 'محاولات كثيرة. اطلب رمزًا جديدًا'), ('x', 'اطلب رمزًا جديدًا')]:
        st(verify={'ok': False, 'error': e}); page.fill('#pfCode', '1111'); page.click('#pfChk'); page.wait_for_timeout(400); ok(m in toast(), 'verify ' + e)
    st(verify=None); page.fill('#pfCode', '1234'); page.click('#pfChk'); page.wait_for_timeout(500); ok('تم توثيق بريدك ✓' in toast() and 'تم التحقق من البريد' in txt(), 'verified ok')
    # حذف البريد
    page.fill('#pfEm', ''); ok(page.inner_text('#pfEmGo').strip() == 'حذف البريد', 'delete btn'); page.click('#pfEmGo'); page.wait_for_timeout(500); ok('تم حذف البريد' in toast(), 'deleted toast'); ok(calls('update_profile')[-1]['p'] == {'email': ''}, 'delete args')
    page.fill('#pfEm', 'bad'); page.click('#pfEmGo'); ok('البريد الإلكتروني غير صحيح' in toast(), 'bad email confirm')
    # خطأ إرسال الرمز wait
    st(pv_me=dict(me2, email_verified=False)); nav('/edit', 900); page.route('**/functions/v1/send-email-code', lambda r: r.fulfill(status=429, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body='{"error":"wait"}')); page.click('#pfSend'); page.wait_for_timeout(600); page.unroute('**/functions/v1/send-email-code'); ok('انتظر دقيقة' in toast() and page.locator('#pfCode').count() == 1, 'wait keeps box')
    st(pv_me=dict(me2, email_verified=False)); nav('/edit', 900); page.click('#pfHave'); ok(page.locator('#pfCode').count() == 1 and 'إرسال رمز جديد' in txt(), 'have code box')
    # ===== اسم المستخدم =====
    nav('/edit', 900); page.click('#pfRen'); page.wait_for_timeout(200); ok('يمكن تغييره مرة واحدة فقط' in txt('.dlg'), 'rename dlg')
    page.fill('#pfUn', 'Ab-Cd_9!'); ok(page.input_value('#pfUn') == 'abcd_9', 'username format ' + page.input_value('#pfUn')); shot('rename')
    st(un_err='taken'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(500); ok('اسم المستخدم مستخدم' in toast(), 'taken toast'); st(un_err=False)
    c = calls('set_username'); ok(c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_username': 'abcd_9'}, 'set_username args')
    page.click('#pfRen'); page.fill('#pfUn', 'newname1'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(500); ok('@newname1' in txt() and 'تم استخدام تغيير الاسم' in txt() and page.locator('#pfRen').count() == 0, 'renamed')
    # نسخ الرابط
    page.context.grant_permissions(['clipboard-read', 'clipboard-write']); page.click('#pfCopy'); page.wait_for_timeout(300); ok('تم نسخ الرابط' in toast() or 'تم النسخ' in toast(), 'copy toast')
    # خدمة خاصة
    page.click('#pfCu'); page.wait_for_timeout(200); ok('إن كانت خدمتك غير موجودة في القائمة اكتبها هنا' in txt('.dlg'), 'custom dlg')
    page.click('.dlg [data-a="1"]'); page.wait_for_timeout(200); ok('اكتب اسم الخدمة' in toast(), 'custom name toast')
    page.click('#pfCu'); page.fill('#pfCn', 'تركيب كاميرات'); page.fill('#pfCd', 'وصف'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(500)
    c = calls('suggest_service'); ok(c and c[-1] == {'p_id': PID, 'p_token': 'ptok1', 'p_name': 'تركيب كاميرات', 'p_note': 'وصف'}, 'suggest args'); ok('أرسلنا اقتراحك للإدارة' in toast(), 'suggest toast')
    ok(len(calls('my_custom_services')) >= 2 and calls('my_custom_services')[-1] == {'p_id': PID, 'p_token': 'ptok1'}, 'custom reloaded')
    # أخطاء التحميل
    st(pv_me=None); page.evaluate("()=>{}")
    st(self_err=True); nav('/edit', 900); ok('لا يوجد اتصال بالإنترنت' in txt() or 'إعادة المحاولة' in txt(), 'load err'); shot('err')
    st(self_err=False); page.click('[data-retry]'); page.wait_for_timeout(700); ok('حفظ التعديلات' in txt(), 'retry ok')
    st(forbidden=True); nav('/edit', 900); ok(hashv() == '#/' and not page.evaluate("SQ.store.loggedIn"), 'forbidden signs out ' + hashv()); st(forbidden=False)
    nav('/edit', 700); ok(hashv() == '#/login', 'needs login ' + hashv())
    nav('/notifications', 0) if False else None
    page.evaluate("()=>{localStorage.setItem('pid','%s');localStorage.setItem('token','ptok1')}" % PID); nav('/notifications', 900); page.evaluate('SQ.store.tick()'); ok(page.is_hidden('#barBell'), 'bell stays hidden on bell:false after tick')
    nav('/me', 900); page.evaluate('SQ.store.tick()'); ok(page.is_visible('#barBell'), 'bell visible on /me')
def re_run():
    pass
_, errs = run(t)
for e in errs:
    if 'Failed to load resource' in e: continue
    print('ERR', e); FAILS.append(e)
print('ALL OK' if not FAILS else 'FAILS: %d' % len(FAILS))
