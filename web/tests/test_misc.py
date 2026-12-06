import os; os.environ['WANTMISC']='1'
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_misc/'
os.makedirs(SH, exist_ok=True)
FAILS = []; CALLS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    api = base + '/rest/v1/rpc/'
    def onreq(r):
        if '/rpc/' in r.url or '/functions/' in r.url:
            try: CALLS.append((r.url.rsplit('/', 1)[1], json.loads(r.post_data or '{}')))
            except Exception: CALLS.append((r.url.rsplit('/', 1)[1], None))
    page.on('request', onreq)
    def ms(**kw): page.evaluate("([u,b])=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.text())", [api + '_misc_set', kw])
    def calls(n): return [a for f, a in CALLS if f == n]
    def nav(h, wait=600):
        if page.evaluate('location.hash') == '#' + h: page.evaluate("()=>{location.hash='#/'}"); page.wait_for_timeout(250)
        page.evaluate("h=>{location.hash='#'+h}", h); page.wait_for_timeout(wait)
    def shot(n):
        page.wait_for_timeout(500); page.screenshot(path=SH + n + '.png', full_page=not page.locator('.ov').count())
    def txt(sel='#view'): return page.inner_text(sel)
    def boot(clear=True):
        page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
        if clear: page.evaluate("()=>localStorage.clear()")
    page.add_init_script("try{if(!sessionStorage.getItem('nosup')&&!localStorage.getItem('store_seen'))localStorage.setItem('store_seen',String(Date.now()))}catch(e){}")
    boot(); ms(reset=True)
    # ===== about =====
    page.reload(); page.wait_for_selector('#boot', state='detached'); nav('/about')
    ok(txt('#barTitle') == 'عن التطبيق', 'about title'); tx = txt()
    for s in ['قريب يوصلك بأقرب مقدم خدمة في منطقتك', 'الدعم على واتساب', 'help@example.com', 'سياسة الخصوصية', 'قوانين التطبيق', 'الإصدار 1.0.0']: ok(s in tx, 'about ' + s)
    ok(page.get_attribute('a[href^="https://wa.me/"]', 'href') == 'https://wa.me/249912345678', 'wa link')
    shot('about')
    page.click('[data-go="/legal/terms"]'); page.wait_for_timeout(500)
    ok(page.evaluate('location.hash') == '#/legal/terms', 'goto terms'); ok('الاستخدام العام' in txt(), 'terms content'); shot('legal_terms')
    page.click('[data-t="0"]'); ok('من نحن' in txt() and 'البيانات التي نجمعها' in txt(), 'privacy tab'); shot('legal_privacy')
    ok('تواصل مع الدعم' in txt(), 'support btn')
    # نص المدير
    ms(m_legal={'privacy': '## عنوان مخصص\n- نقطة أولى\nفقرة <b>x</b>', 'terms': '', 'updated': 1})
    page.reload(); page.wait_for_selector('#boot', state='detached'); nav('/legal/privacy')
    ok('عنوان مخصص' in txt() and 'نقطة أولى' in txt() and '<b>x</b>' in txt(), 'admin legal + escaped')
    ms(m_legal=None)
    # ===== location =====
    page.reload(); page.wait_for_selector('#boot', state='detached'); nav('/location')
    ok(txt('#barTitle') == 'موقعي', 'loc title'); tx = txt()
    ok('حدّد موقعي تلقائيًا (GPS)' in tx and 'أو اختر ولايتك ثم مدينتك' in tx, 'loc texts'); shot('location')
    ms(m_closed='khartoum'); page.reload(); page.wait_for_selector('#boot', state='detached'); nav('/location')
    ok('غير متاحة حاليًا' in txt(), 'closed state'); shot('location_closed')
    ms(m_closed=''); page.reload(); page.wait_for_selector('#boot', state='detached'); nav('/location')
    first = page.get_attribute('[data-st]', 'data-st'); page.click('[data-st]'); page.wait_for_timeout(300)
    ok(txt('#barTitle') != 'موقعي', 'state title'); shot('location_cities')
    page.evaluate("()=>SQ.back()"); page.wait_for_timeout(300); ok(txt('#barTitle') == 'موقعي', 'back to states')
    page.click('[data-st]'); page.wait_for_timeout(300); page.click('[data-ct]'); page.wait_for_timeout(500)
    loc = page.evaluate("()=>JSON.parse(JSON.parse(localStorage.getItem('flutter.loc')||'null'))")
    ok(loc and loc.get('city_id') and loc.get('gps') is False and loc.get('label'), 'loc saved ' + str(loc))
    # ===== report =====
    page.evaluate("()=>{['aid','atoken','pid','token'].forEach(k=>localStorage.removeItem(k))}"); nav('/report')
    ok('سجّل الدخول للإبلاغ' in txt(), 'report anon'); shot('report_anon')
    page.click('#rpLogin'); page.wait_for_timeout(400); ok(page.evaluate('location.hash') == '#/login', 'to login')
    page.evaluate("()=>{localStorage.setItem('aid','a1');localStorage.setItem('atoken','at1');localStorage.setItem('pid','p9');localStorage.setItem('token','pt9')}")
    nav('/report'); ok('كل الحقول مطلوبة' in txt(), 'report form'); shot('report_form')
    page.click('#rpGo'); page.wait_for_timeout(200)
    ok(page.locator('.rp-f .bad').count() == 4, 'validation 4 bad'); shot('report_invalid')
    ok(not calls('submit_issue'), 'no rpc when invalid')
    page.select_option('#rpK', 'الإبلاغ عن مستخدم'); page.fill('#rpW', 'abc'); page.wait_for_timeout(100)
    ok(page.is_hidden('#rpCh'), 'chips hidden for user kind'); ok('الصق رابط' in page.get_attribute('#rpW', 'placeholder'), 'url ph')
    page.fill('#rpD', 'وصف المشكلة بالتفصيل'); page.fill('#rpM', 'bad'); page.click('#rpGo'); page.wait_for_timeout(200)
    ok(page.locator('#fW.bad').count() == 1 and page.locator('#fM.bad').count() == 1, 'link+mail invalid'); ok(not calls('submit_issue'), 'still none')
    page.fill('#rpW', 'saqapp.net/sanayei/ali'); page.fill('#rpM', 'a@b.co')
    ms(m_issue_err='boom'); page.click('#rpGo'); page.wait_for_timeout(500); ok(page.locator('#toast').inner_text() != '', 'error toast'); ok(page.is_enabled('#rpGo'), 'btn re-enabled'); shot('report_error')
    ms(m_issue_err=None); page.click('#rpGo'); page.wait_for_timeout(700)
    c = calls('submit_issue')[-1]
    ok(c == {'p_acc': 'a1', 'p_acc_token': 'at1', 'p_pid': 'p9', 'p_ptoken': 'pt9', 'p_kind': 'الإبلاغ عن مستخدم', 'p_url': 'saqapp.net/sanayei/ali', 'p_desc': 'وصف المشكلة بالتفصيل', 'p_email': 'a@b.co'}, 'submit args ' + str(c))
    m = calls('send-issue-mail'); ok(m and m[-1] == {'issue': '77', 'acc': 'a1', 'acc_token': 'at1', 'pid': 'p9', 'ptoken': 'pt9'}, 'mail args ' + str(m))
    ok('تم استلام طلبك' in txt() and 'راجع بريدك الإلكتروني' in txt(), 'report success'); shot('report_ok')
    # ===== drawer: counter + store item =====
    page.click('#barMenu'); page.wait_for_selector('#drawer.open'); page.wait_for_timeout(450)
    d = txt('#drawer'); ok('4 خدمة نُفّذت عبر قريب' in d, 'done counter'); ok('حمّل التطبيق' in d, 'store item')
    ok(d.index('تابعنا على مواقع التواصل') < d.index('نُفّذت'), 'counter under socials'); shot('drawer')
    page.click('[data-dk="dl"]'); page.wait_for_selector('.dlg.sd', timeout=3000); page.wait_for_selector('#sdQr svg', timeout=3000)
    ok('حمّل تطبيق قريب' in txt('.dlg.sd') and 'Google Play' in txt('.dlg.sd') and 'امسح الرمز بهاتفك' in txt('.dlg.sd'), 'store texts')
    ok(page.get_attribute('.sd-bt', 'href').startswith('https://play.google.com/'), 'store link'); shot('store_dialog')
    page.click('[data-sc]'); page.wait_for_timeout(300); ok(page.locator('.dlg.sd').count() == 0, 'store closed')
    # الإخفاء: show_play=false أو رابط غير play
    for cfgv, name in [({'show_play': False}, 'off'), ({'play_url': 'https://evil.example/x'}, 'evil'), ({'show_done_count': False}, 'nodone'), ({'done_count': 0}, 'zero')]:
        ms(m_cfg=cfgv); page.reload(); page.wait_for_selector('#boot', state='detached'); page.click('#barMenu'); page.wait_for_timeout(450); d = txt('#drawer')
        if name in ('off', 'evil'): ok('حمّل التطبيق' not in d, 'store hidden ' + name)
        else: ok('نُفّذت' not in d, 'counter hidden ' + name)
    ms(m_cfg=None)
    # ===== hooks.start: ترويج مرة واحدة ثم نافذة المتجر =====
    ms(m_promo={'id': 5, 'title': 'عرض <i>خاص</i>', 'body': 'نص الإشعار', 'links': []})
    page.goto(base + '/index.html?api=' + base + '#/'); page.evaluate("()=>{sessionStorage.setItem('nosup','1');localStorage.clear()}"); page.reload(); page.wait_for_selector('#boot', state='detached')
    page.wait_for_selector('.dlg.pp', timeout=5000); ok('نص الإشعار' in txt('.dlg.pp') and '<i>' in txt('.dlg.pp'), 'promo shown + escaped')
    ok(calls('promo_latest')[-1] == {'p_popup_only': True}, 'promo args'); shot('promo'); page.click('[data-pc]'); page.wait_for_timeout(300)
    ok(page.locator('.dlg.pp').count() == 0, 'promo closed'); ok(page.evaluate("JSON.parse(localStorage.getItem('flutter.promo_seen'))") == '5', 'promo_seen')
    page.wait_for_selector('.dlg.sd', timeout=6000); ok(True, 'store popup auto'); page.click('[data-sc]'); page.wait_for_timeout(300)
    ok(page.evaluate("+localStorage.getItem('flutter.store_seen')") > 0, 'store_seen set')
    page.reload(); page.wait_for_selector('#boot', state='detached'); page.wait_for_timeout(5500)
    ok(page.locator('.ov').count() == 0, 'no popups on second visit')
    return None
out, errs = run(t)
errs = [e for e in errs if 'status of 400' not in e]  # الخطأ المتعمّد في submit_issue
print('ERRORS', errs); print('FAILS', FAILS)
sys.exit(1 if (FAILS or errs) else 0)
