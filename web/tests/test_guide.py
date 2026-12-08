import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_guide/'
os.makedirs(SH, exist_ok=True)
FAILS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>localStorage.clear()")
    page.evaluate("location.hash='#/forgot'"); page.wait_for_selector('#gd:not([hidden])', timeout=6000); page.wait_for_timeout(1200)
    ok(page.evaluate("document.querySelector('#gd .hi').classList.contains('on')"), 'hint shown')
    ok(not page.evaluate("document.getElementById('gd').classList.contains('open')"), 'panel not auto open')
    page.screenshot(path=SH + '1_hint.png')
    page.wait_for_timeout(2600)
    ok(not page.evaluate("document.querySelector('#gd .hi').classList.contains('on')"), 'hint gone')
    page.click('#gd .fab'); page.wait_for_timeout(500)
    ok('استعادة كلمة السر' in page.inner_text('#gd .pn'), 'forgot content')
    page.screenshot(path=SH + '2_open.png')
    page.click('#gd .mn'); page.wait_for_timeout(500)
    ok(not page.evaluate("document.getElementById('gd').classList.contains('open')"), 'minimized')
    page.evaluate("location.hash='#/welcome'"); page.wait_for_timeout(800)
    ok(page.evaluate("document.getElementById('gd').hidden"), 'hidden on welcome')
    for h in ['/', '/login', '/register', '/about', '/legal/privacy', '/report', '/requests']:
        page.evaluate("h=>location.hash='#'+h", h); page.wait_for_timeout(700)
        ok(not page.evaluate("document.getElementById('gd').hidden"), 'visible ' + h)
out, errs = run(t); print(errs)
print('FAILS', FAILS)
