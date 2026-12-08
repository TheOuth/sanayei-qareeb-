import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_reg/'
os.makedirs(SH, exist_ok=True)
FAILS = []; CALLS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    def onreq(r):
        if '/rpc/' in r.url:
            try: CALLS.append((r.url.rsplit('/', 1)[1], json.loads(r.post_data or '{}')))
            except Exception: pass
    page.on('request', onreq)
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>localStorage.clear()")
    page.evaluate("location.hash='#/register'"); page.wait_for_selector('#rgGo', timeout=6000); page.wait_for_timeout(600)
    ok(page.inner_text('#barTitle') == 'إنشاء حساب', 'title')
    page.screenshot(path=SH + '1_top.png', clip={'x': 0, 'y': 40, 'width': 390, 'height': 560})
    # الروبوت موجود ويرحّب
    ok(page.query_selector('.mas-w') is not None, 'mascot present')
    # قوة كلمة السر
    page.click('#rgPw'); page.keyboard.type('abc', delay=10); page.wait_for_timeout(300)
    ok('قصيرة' in page.inner_text('#rgBt'), 'short label'); 
    page.fill('#rgPw', ''); page.keyboard.type('abcdefgh1A!x', delay=10); page.wait_for_timeout(300)
    ok(page.inner_text('#rgBt') in ('قوية', 'ممتازة'), 'strong label: ' + page.inner_text('#rgBt'))
    ok('قوية' in page.inner_text('.mas-b') or 'ممتازة' in page.inner_text('.mas-b'), 'mascot bubble strength')
    page.screenshot(path=SH + '2_pw.png', clip={'x': 0, 'y': 40, 'width': 390, 'height': 560})
    # تحقق الإرسال: الاسم الرباعي
    page.click('#rgGo'); page.wait_for_timeout(200)
    ok('اسمك الرباعي' in page.inner_text('#toast'), 'name validation')
    ok('warn' in (page.get_attribute('.mas-b .bb', 'class') or ''), 'mascot oops bubble warn')
    # تعبئة كاملة
    page.fill('#rgName', 'محمد أحمد علي حسن'); page.fill('#rgPhone', '912345678')
    page.select_option('#rgD', '5'); page.select_option('#rgM', '3'); page.select_option('#rgY', '1990')
    sts = page.evaluate("SQ.meta.states.map(s=>s.id)"); page.select_option('#rgSt', sts[0])
    cts = page.evaluate("(()=>{var s=SQ.meta.states[0];return s.cities.map(c=>c.id)})()"); page.select_option('#rgCt', cts[0])
    page.click('[data-sv]'); page.fill('#rgExp', '5'); page.fill('#rgPr', '20000'); page.fill('#rgPx', '40000'); page.fill('#rgBio', 'سباك محترف عندي خبرة طويلة في السباكة')
    page.click('#rgGo'); page.wait_for_timeout(200)
    ok('الشروط' in page.inner_text('#toast'), 'terms validation')
    page.check('#rgOk'); page.click('#rgGo'); page.wait_for_timeout(800)
    r = [a for f, a in CALLS if f == 'register_provider']
    ok(r and r[-1]['p']['name'] == 'محمد أحمد علي حسن' and r[-1]['p']['phone'] == '+249912345678' and r[-1]['p']['password'] == 'abcdefgh1A!x' and r[-1]['p']['birth_date'] == '1990-03-05', 'register_provider body: %s' % (r[-1] if r else None))
    print('hash', page.evaluate('location.hash'))
    print('FAILS', FAILS)
out, errs = run(t); print(errs)
