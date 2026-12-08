import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_auth/'
os.makedirs(SH, exist_ok=True)
FAILS = []
CALLS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
STUB = """SQ.ui.profileForm=function(el,o){el.innerHTML='<div id="pfS">'+(o.header||'')+'<button id="pfGo" class="btn">حفظ</button><button id="pfBad" class="btn">خطأ</button></div>';
 el.querySelector('#pfGo').onclick=function(){o.onSubmit({phone:'+249912345678',password:'secret1',name:'a b c d'}).then(function(){window.__subm='ok'},function(e){window.__subm='err'})};
 window.__pfOpts=o;};"""
def t(page, base):
    api = base + '/rest/v1/rpc/'
    def onreq(r):
        if '/rpc/' in r.url or '/functions/' in r.url:
            try: CALLS.append((r.url.rsplit('/', 1)[1], json.loads(r.post_data or '{}')))
            except Exception: CALLS.append((r.url.rsplit('/', 1)[1], None))
    page.on('request', onreq)
    page.route('**/js/register_form.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body=STUB))
    def au(**kw): page.evaluate("([u,b])=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.text())", [api + '_au_set', kw])
    def calls(n): return [a for f, a in CALLS if f == n]
    def nav(h, wait=500):
        page.evaluate("h=>{location.hash='#'+h}", h); page.wait_for_timeout(wait)
    def shot(n): page.screenshot(path=SH + n + '.png', full_page=True)
    def toast(): return page.inner_text('#toast')
    def hashv(): return page.evaluate('location.hash')
    def cfg(): page.evaluate("SQ.meta.cfg.support_whatsapp='+249 912 345 678'")
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>localStorage.clear()"); au(reset=True)
    # ===== login =====
    nav('/login'); ok(page.inner_text('#barTitle') == 'تسجيل الدخول', 'login title')
    tx = page.inner_text('#view')
    for s in ['رقم الهاتف', 'الدخول باسم المستخدم أو البريد الإلكتروني', 'كلمة السر', 'دخول', 'ما عندي حساب؟ إنشاء حساب جديد', 'نسيت كلمة السر؟', 'لا تكتب الصفر']:
        ok(s in tx, 'login text ' + s)
    shot('login_phone')
    page.click('#lgGo'); ok('اكتب رقم هاتفك: 9 أرقام تبدأ بـ 9 أو 1 (بدون صفر)' in toast(), 'login phone validation')
    page.fill('#lgPh', '٩١٢٣٤٥٦٧٨'); ok(page.input_value('#lgPh') == '912345678', 'arabic digits')
    page.click('#lgGo'); ok('اكتب كلمة السر' in toast(), 'login pw empty')
    page.fill('#lgPw', 'wrong'); page.click('#lgGo'); page.wait_for_timeout(300); ok('الرقم أو كلمة السر غير صحيحة' in toast(), 'invalid phone msg')
    c = calls('account_login'); ok(c and c[-1]['p_login'] == '+249912345678' and c[-1]['p_password'] == 'wrong' and c[-1]['p_anon'] and set(c[-1]) == {'p_login', 'p_password', 'p_anon'}, 'account_login args %s' % (c[-1:],))
    ok(page.is_enabled('#lgGo') and page.inner_text('#lgGo') == 'دخول', 'busy reset')
    page.click('#lgPw ~ .pw-t') if False else page.click('[data-eye]'); ok(page.get_attribute('#lgPw', 'type') == 'text', 'eye show'); page.click('[data-eye]'); ok(page.get_attribute('#lgPw', 'type') == 'password', 'eye hide')
    page.fill('#lgPw', 'locked1'); page.click('#lgGo'); page.wait_for_timeout(300); ok('محاولات' in toast() or 'تم إيقاف' in toast(), 'locked msg: ' + toast())
    page.fill('#lgPw', 'rate1'); page.click('#lgGo'); page.wait_for_timeout(300); ok('محاولات كثيرة في وقت قصير' in toast(), 'rate_limited msg')
    # التحويل لاسم المستخدم
    page.click('#lgSw'); ok(page.is_visible('#lgId') and page.inner_text('#lgSw') == 'الدخول برقم الهاتف', 'switch to id'); shot('login_id')
    page.click('#lgGo'); ok('اكتب اسم المستخدم أو البريد الإلكتروني' in toast(), 'id validation')
    page.fill('#lgId', 'mo'); page.click('#lgGo'); ok('اكتب اسم المستخدم أو البريد الإلكتروني' in toast(), 'id <3')
    page.fill('#lgId', 'mohamed1'); page.fill('#lgPw', 'wrong'); page.click('#lgGo'); page.wait_for_timeout(300); ok('البيانات أو كلمة السر غير صحيحة' in toast(), 'invalid id msg')
    ok(calls('account_login')[-1]['p_login'] == 'mohamed1', 'id login arg')
    # نسيت كلمة السر يحمل القيمة
    page.click('#lgForgot'); page.wait_for_timeout(400); ok(hashv() == '#/forgot?i=mohamed1', 'forgot carries id ' + hashv()); ok(page.input_value('#fgId') == 'mohamed1', 'forgot prefilled')
    nav('/login'); page.fill('#lgPh', '912345678'); page.click('#lgForgot'); page.wait_for_timeout(300); ok(page.input_value('#fgId') == '0912345678', 'forgot carries phone')
    # دخول ناجح كمقدم خدمة
    nav('/login'); page.fill('#lgPh', '912345678'); page.fill('#lgPw', 'secret1'); page.click('#lgGo'); page.wait_for_timeout(900)
    ok(hashv() in ('#/', ''), 'login success -> home ' + hashv()); ok(page.evaluate("[JSON.parse(localStorage['flutter.pid']||'null'),JSON.parse(localStorage['flutter.token']||'null'),JSON.parse(localStorage['flutter.aid']||'null'),JSON.parse(localStorage['flutter.atoken']||'null'),JSON.parse(localStorage['flutter.a_name']||'null'),JSON.parse(localStorage['flutter.a_phone']||'null'),JSON.parse(localStorage['flutter.last_phone']||'null')].join('|')") == '00000000-0000-0000-0000-0000000000a1|ptok1|acc1|atok1|محمد أحمد عثمان حسن|+249912345678|0912345678', 'store keys ' + page.evaluate("JSON.stringify(localStorage)"))
    ok(page.query_selector('.authfx.in') is not None, 'authfx'); shot('login_success')
    ok(len(calls('provider_self')) >= 1, 'provider_self called')
    # الدخول يحفظ الهاتف الأخير
    page.evaluate("()=>SQ.store.signOut()"); nav('/login'); ok(page.input_value('#lgPh') == '912345678', 'last phone prefilled')
    # runAfterAuth
    page.evaluate("()=>{window.__after=0;SQ.store.afterAuth=function(){window.__after++}}"); page.fill('#lgPw', 'cust1'); page.click('#lgGo'); page.wait_for_timeout(700)
    ok(page.evaluate('window.__after') == 1, 'runAfterAuth'); ok(page.evaluate("JSON.parse(localStorage['flutter.pid']||'null')") is None and page.evaluate("JSON.parse(localStorage['flutter.aid']||'null')") == 'acc2', 'customer sign-in (no provider)')
    # محظور -> لوحة الخدمات
    page.evaluate("()=>SQ.store.signOut()"); au(reset=True); nav('/login'); page.fill('#lgPh', '912345678'); page.fill('#lgPw', 'banned1'); page.click('#lgGo'); page.wait_for_timeout(900)
    ok(hashv() == '#/dash', 'banned -> dash ' + hashv()); page.evaluate("()=>SQ.store.signOut()")
    # ===== register =====
    page.evaluate("()=>localStorage.clear()"); au(reset=True)
    nav('/register'); ok(page.inner_text('#barTitle') == 'إنشاء حساب', 'register title'); ok('التسجيل خاص بمقدمي الخدمات' in page.inner_text('#view'), 'registration note'); shot('register_new')
    page.click('#pfGo'); page.wait_for_timeout(900)
    r = calls('register_provider'); ok(r and set(r[-1]) == {'p'}, 'register_provider args'); a = calls('account_login'); ok(a and a[-1]['p_login'] == '+249912345678' and a[-1]['p_password'] == 'secret1', 'register links account')
    ok(hashv() in ('#/', ''), 'register -> home'); ok('تم إنشاء ملفك وهو قيد المراجعة. تابع حالته من «ملفي» في القائمة' in toast(), 'register toast'); ok(page.evaluate('window.__subm') == 'ok', 'submit promise ok')
    ok(page.evaluate("JSON.parse(localStorage['flutter.aid']||'null')") == 'acc1', 'registered signInAccount')
    page.evaluate("()=>localStorage.clear()"); au(reset=True)
    page.evaluate("()=>{localStorage.setItem('aid','acc9');localStorage.setItem('atoken','at9')}"); nav('/register'); ok(page.inner_text('#barTitle') == 'التسجيل كمقدم خدمة', 'register fromAcc title')
    ok('حسابك موجود. أكمل بيانات عملك وسيصير حسابك حساب مقدم خدمة بنفس الدخول.' in page.inner_text('#view') and page.evaluate('window.__pfOpts.fromAccount') is True, 'fromAcc header'); shot('register_fromacc')
    page.click('#pfGo'); page.wait_for_timeout(700); b = calls('account_become_provider'); ok(b and b[-1]['p_id'] == 'acc9' and b[-1]['p_token'] == 'at9' and 'p' in b[-1], 'become_provider args'); ok(page.evaluate("JSON.parse(localStorage['flutter.pid']||'null')") == '00000000-0000-0000-0000-0000000000a1', 'become signIn')
    page.evaluate("()=>SQ.store.signOut()")
    # ===== forgot =====
    nav('/forgot'); ok(page.inner_text('#barTitle') == 'استعادة كلمة السر', 'forgot title'); ok(not page.is_visible('#barMenu') and not page.is_visible('#barBell'), 'forgot no menu/bell')
    tx = page.inner_text('#view'); ok('اكتب رقم هاتفك أو اسم المستخدم أو بريدك، وسنرسل رمزًا من 6 أرقام إلى بريدك الموثّق.' in tx and 'أرسل الرمز' in tx and 'Spam' in tx, 'forgot texts'); shot('forgot_1')
    page.click('#fgSend'); ok('اكتب رقم هاتفك أو اسم المستخدم أو بريدك' in toast(), 'forgot empty')
    au(no_email=True); cfg(); page.fill('#fgId', '912 345 678'); page.click('#fgSend'); page.wait_for_timeout(400)
    ok(calls('send-reset-code')[-1] == {'login': '+249912345678'}, 'send-reset-code arg phone %s' % calls('send-reset-code')[-1:]); ok('حسابك لا يملك بريدًا موثّقًا' in page.inner_text('#view') and 'تواصل مع الدعم' in page.inner_text('#view'), 'no_email card'); shot('forgot_noemail')
    au(no_email=False); page.fill('#fgId', 'MoUser'); page.click('#fgSend'); page.wait_for_timeout(400); ok(calls('send-reset-code')[-1] == {'login': 'MoUser'}, 'login arg username')
    ok('أرسلنا الرمز إلى mo***@gmail.com' in page.inner_text('#view') and page.is_visible('#fgCode') and page.is_disabled('#fgId'), 'stage2'); ok('إن كان الحساب موجودًا وبريده موثّقًا فقد أرسلنا الرمز' in toast(), 'sent toast')
    ok('إعادة الإرسال بعد 6' in page.inner_text('#fgRe') and page.is_disabled('#fgRe'), 'cooldown ' + page.inner_text('#fgRe')); shot('forgot_2')
    page.click('#fgReset'); ok('اكتب الرمز المكوّن من 6 أرقام' in toast(), 'code len')
    page.fill('#fgCode', '111111'); page.fill('#fgPw', '123'); page.click('#fgReset'); ok('كلمة السر الجديدة 6 أحرف على الأقل' in toast(), 'pw short')
    page.fill('#fgPw', '123456'); page.fill('#fgPw2', '1234567'); page.click('#fgReset'); ok('كلمتا السر غير متطابقتين' in toast(), 'mismatch')
    page.fill('#fgPw2', '123456')
    for code, msg in [('000000', 'الرمز غير صحيح (متبقي 3 محاولات)'), ('222222', 'انتهت صلاحية الرمز، اطلب رمزًا جديدًا'), ('333333', 'محاولات كثيرة، اطلب رمزًا جديدًا'), ('444444', 'كلمة السر قصيرة (6 أحرف على الأقل)')]:
        page.fill('#fgCode', code); page.click('#fgReset'); page.wait_for_timeout(300); ok(msg in toast(), 'reset msg ' + code + ' ' + toast())
        if code in ('222222', '333333'): ok(page.input_value('#fgCode') == '', 'code cleared ' + code)
    page.fill('#fgCode', '111111'); page.click('#fgReset'); page.wait_for_timeout(800)
    rr = calls('reset_password_with_code')[-1]; ok(rr == {'p_login': 'MoUser', 'p_code': '111111', 'p_new': '123456'}, 'reset args %s' % rr)
    ok(hashv() in ('#/', '') and page.evaluate("JSON.parse(localStorage['flutter.token']||'null')") == 'ptok-reset' and 'تم تغيير كلمة السر وتسجيل دخولك' in toast(), 'reset success'); page.evaluate("()=>SQ.store.signOut()")
    # ===== delete account =====
    page.evaluate("()=>{localStorage.setItem('pid','%s');localStorage.setItem('token','ptok1')}" % 'p-id'); au(reset=True)
    nav('/delete-account'); ok(page.inner_text('#barTitle') == 'حذف الحساب', 'del title'); tx = page.inner_text('#view')
    for s in ['تنبيه: حذف الحساب نهائي. سيختفي ملفك من البحث وتُحذف تقييماتك وطلباتك ولا يمكن استرجاعها.', 'الخطوة 1: كلمة السر', 'لم توثّق بريدًا إلكترونيًا، لذلك الحذف يتطلب كلمة السر فقط', 'أفهم أن الحذف نهائي ولا رجعة فيه', 'حذف حسابي نهائيًا']: ok(s in tx, 'del text ' + s[:20])
    ok(page.is_disabled('#dwDel'), 'del disabled w/o agree'); shot('delete_unverified')
    page.check('#dwAgree'); ok(page.is_enabled('#dwDel'), 'del enabled'); page.click('#dwDel'); ok('اكتب كلمة السر' in toast(), 'del pw empty')
    page.fill('#dwPw', 'bad'); page.click('#dwDel'); page.wait_for_selector('.dlg'); ok('تأكيد أخير' in page.inner_text('.dlg') and 'سيُحذف حسابك وكل بياناتك نهائيًا ولا يمكن استرجاعه.' in page.inner_text('.dlg'), 'confirm dlg'); shot('delete_confirm')
    page.click('.dlg [data-a="0"]'); page.wait_for_timeout(200); ok(not calls('delete_account'), 'cancel does not call')
    page.click('#dwDel'); page.wait_for_selector('.dlg'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(400); ok('كلمة السر غير صحيحة' in toast(), 'wrong_password')
    d = calls('delete_account')[-1]; ok(d == {'p_id': 'p-id', 'p_token': 'ptok1', 'p_password': 'bad', 'p_code': None}, 'delete args %s' % d)
    # موثّق
    au(email='mo@gmail.com', email_verified=True); nav('/'); nav('/delete-account'); tx = page.inner_text('#view'); ok('الخطوة 2: رمز يصل إلى بريدك (mo@gmail.com)' in tx and 'أرسل رمز الحذف' in tx and 'Spam' in tx, 'verified step2'); ok(not page.is_visible('#dwCode'), 'code hidden before send'); shot('delete_verified')
    page.check('#dwAgree'); page.fill('#dwPw', 'pass123'); page.click('#dwDel'); ok('اكتب رمز الحذف الذي وصل لبريدك' in toast(), 'need code')
    page.route('**/functions/v1/send-email-code', lambda r: r.fulfill(status=429, content_type='application/json', body='{"error":"wait"}'))
    page.click('#dwSend'); page.wait_for_timeout(400); ok('انتظر دقيقة ثم أعد إرسال الرمز' in toast() and page.is_visible('#dwCode'), 'wait -> code shown'); page.unroute('**/functions/v1/send-email-code')
    page.wait_for_timeout(1100)
    page.evaluate("()=>{}"); nav('/'); nav('/delete-account'); page.click('#dwSend'); page.wait_for_timeout(400)
    ok(calls('send-email-code')[-1] == {'id': 'p-id', 'token': 'ptok1', 'purpose': 'delete'}, 'send-email-code args'); ok('أرسلنا رمز الحذف إلى بريدك' in toast() and 'إعادة الإرسال (' in page.inner_text('#dwSend') and page.is_disabled('#dwSend'), 'sent+cool ' + page.inner_text('#dwSend')); shot('delete_sent')
    page.check('#dwAgree'); page.fill('#dwPw', 'pass123'); page.fill('#dwCode', '9999'); page.click('#dwDel'); page.wait_for_selector('.dlg'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(400)
    ok('الرمز غير صحيح (متبقي 2 محاولات)' in toast() and page.input_value('#dwCode') == '', 'wrong_code'); ok(calls('delete_account')[-1]['p_code'] == '9999', 'code arg')
    page.fill('#dwCode', '1234'); page.click('#dwDel'); page.wait_for_selector('.dlg'); page.click('.dlg [data-a="1"]'); page.wait_for_timeout(700)
    ok('تم حذف حسابك' in toast() and page.evaluate("JSON.parse(localStorage['flutter.pid']||'null')") is None and hashv() in ('#/', ''), 'delete success')
    nav('/delete-account'); page.wait_for_timeout(300); ok(hashv() == '#/login', 'delete w/o login -> login')
    # ===== banned =====
    page.evaluate("()=>{localStorage.setItem('pid','p-id');localStorage.setItem('token','ptok1')}"); au(reset=True); cfg()
    nav('/banned'); tx = page.inner_text('#view')
    for s in ['حسابك محظور', 'تم حظر حسابك لمخالفة قوانين التطبيق. لن يظهر ملفك للزبائن ولن تصلك طلبات.', 'السبب: التعامل خارج التطبيق', 'عمولة غير مسدّدة: 12500 جنيه', 'تقديم طعن', 'تواصل مع الدعم']: ok(s in tx, 'ban text ' + s)
    ok(calls('provider_ban_info')[-1] == {'p_id': 'p-id', 'p_token': 'ptok1'}, 'ban info args'); shot('banned_main')
    page.click('#bnOpen'); ok('فرصة لمراجعة حسابك' in page.inner_text('#view') and 'أرى أن الحظر تم عن طريق الخطأ' in page.inner_text('#view') and not page.is_visible('#bnOpen') if page.query_selector('#bnOpen') else True, 'form open'); shot('banned_form')
    page.click('#bnSend'); ok('اكتب توضيحًا لا يقل عن 15 حرفًا' in toast(), 'short body'); page.fill('#bnBody', 'x' * 20); page.click('#bnSend'); ok('أكّد التعهد أولًا' in toast(), 'pledge')
    page.click('[data-k="pay"]'); page.check('#bnPl'); page.click('#bnSend'); page.wait_for_timeout(500)
    ap = calls('submit_appeal')[-1]; ok(ap == {'p_id': 'p-id', 'p_token': 'ptok1', 'p_kind': 'pay', 'p_body': 'x' * 20}, 'appeal args %s' % ap)
    ok('وصلنا طعنك وسنراجعه قريبًا' in toast() and 'طعنك قيد المراجعة' in page.inner_text('#view') and 'طعنك: ' + 'x' * 20 in page.inner_text('#view') and 'تقديم طعن' not in page.inner_text('#view'), 'pending appeal view'); shot('banned_pending')
    au(appeal={'status': 'rejected', 'note': 'لا مبرر'}, can_appeal=False); nav('/'); nav('/banned'); tx = page.inner_text('#view')
    ok('لم يُقبل طعنك السابق' in tx and 'ملاحظة الإدارة: لا مبرر' in tx and 'يمكنك تقديم طعن جديد بعد 3 أيام من الرد على طعنك السابق.' in tx, 'rejected'); shot('banned_rejected')
    au(appeal={'status': 'rejected', 'note': ''}, can_appeal=True, due=0, reason=''); nav('/'); nav('/banned'); tx = page.inner_text('#view'); ok('راجعنا طلبك ولم نجد ما يستدعي استعادة الحساب حاليًا.' in tx and 'تقديم طعن' in tx and 'عمولة' not in tx and 'السبب' not in tx, 'rejected default')
    page.click('#bnOpen'); page.click('#bnCancel'); ok(page.query_selector('#bnBody') is None, 'cancel form')
    au(appeal_err='appeal_pending'); au(appeal=None); nav('/'); nav('/banned'); page.click('#bnOpen'); page.fill('#bnBody', 'y' * 16); page.check('#bnPl'); page.click('#bnSend'); page.wait_for_timeout(400); ok('لديك طعن قيد المراجعة' in toast(), 'appeal err msg')
    au(ban_err=True); nav('/'); nav('/banned'); ok('لا يوجد اتصال' in page.inner_text('#view') or 'حدث خطأ' in page.inner_text('#view'), 'ban err'); ok(page.query_selector('[data-retry]') is not None, 'retry btn'); shot('banned_err')
    au(ban_err=False); page.click('[data-retry]'); page.wait_for_timeout(500); ok('حسابك محظور' in page.inner_text('#view'), 'retry works')
    page.evaluate("()=>SQ.store.signOut()"); nav("/"); nav("/banned"); page.wait_for_timeout(300); ok(hashv() == '#/login', 'banned w/o login -> login')
    # ===== welcome =====
    nav('/welcome'); ok(page.is_visible('.wl') and not page.is_visible('#bar'), 'welcome overlay'); ok('ابحث عن مقدم خدمة قريب' in page.inner_text('.wl') and 'تخطي' in page.inner_text('.wl'), 'welcome p1'); shot('welcome_1')
    page.click('[data-w=next]'); ok('اطلب الخدمة بسهولة' in page.inner_text('.wl'), 'welcome p2'); shot('welcome_2')
    page.click('[data-w=next]'); tx = page.inner_text('.wl'); ok('هل أنت مقدم خدمة؟' in tx and '2. اختر «إنشاء حساب» ثم أكمل بياناتك' in tx and 'أنا زبون، ابدأ التصفح' in tx and 'إنشاء حساب مقدم خدمة الآن' in tx, 'welcome p3'); shot('welcome_3')
    page.click('[data-w=reg]'); page.wait_for_timeout(500); ok(hashv() == '#/register' and page.query_selector('.wl') is None and page.evaluate("JSON.parse(localStorage['flutter.onb_done']||'null')") == '1', 'welcome reg ' + hashv())
    nav('/welcome'); page.click('[data-w=skip]'); page.wait_for_timeout(400); ok(hashv() in ('#/', '') and page.query_selector('.wl') is None, 'welcome skip')
    # لقطات الهاتف الصغير لتخطيط
    nav('/login'); shot('login_final')
out, errs = run(t)
print('ERRORS', errs)
print('FAILS', FAILS)
sys.exit(1 if (FAILS or errs) else 0)
