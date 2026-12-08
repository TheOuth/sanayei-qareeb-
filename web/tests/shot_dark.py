import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_dark/'
os.makedirs(SH, exist_ok=True)
def t(page, base):
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>localStorage.clear()")
    page.evaluate("SQ.openDrawer()"); page.wait_for_timeout(500)
    page.click('[data-th=dark]'); page.wait_for_timeout(400)
    assert page.evaluate("document.documentElement.getAttribute('data-theme')")=='dark'
    page.evaluate("document.querySelector('#drawer').scrollTop=9999;document.querySelector('#dr-body').scrollTop=9999")
    page.screenshot(path=SH+'1_drawer.png')
    page.click('[data-rb]'); page.wait_for_timeout(300)
    assert page.evaluate("document.documentElement.classList.contains('noguide')")
    page.click('[data-rb]'); page.evaluate("SQ.closeDrawer()")
    for n,h in [('home','/'),('login','/login'),('about','/about'),('reg','/register')]:
        page.evaluate("h=>location.hash='#'+h",h); page.wait_for_timeout(1200); page.screenshot(path=SH+n+'.png')
    page.reload(); page.wait_for_timeout(1500)
    assert page.evaluate("document.documentElement.getAttribute('data-theme')")=='dark', 'persist'
    page.evaluate("SQ.openDrawer()"); page.click('[data-th=light]'); page.wait_for_timeout(300)
    assert page.evaluate("document.documentElement.getAttribute('data-theme')")is None
    print('OK')
run(t)
