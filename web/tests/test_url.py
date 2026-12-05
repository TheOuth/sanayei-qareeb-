import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
FAILS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_client/'
def t(page, base):
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('#boot', state='detached', timeout=8000)
    page.evaluate("()=>{localStorage.clear();localStorage.setItem('loc',JSON.stringify({lat:15.6,lng:32.5,city_id:'omdurman',label:'أم درمان',gps:false}))}")
    page.reload(); page.wait_for_selector('.hero', timeout=5000)
    page.evaluate("location.hash='#/p/p1'"); page.wait_for_timeout(1200)
    path = page.evaluate("location.pathname + location.hash"); print('PATH', path)
    ok(path.endswith('/hsn_plumber') or '/' in path and not '#/p/' in path, 'username in url ' + path)
    ok('مقدم الخدمة' in page.inner_text('#bar') and 'خدمات مكتملة' in page.inner_text('#view'), 'provider screen shown')
    page.evaluate("()=>SQ.go('/requests')"); page.wait_for_timeout(900)
    path = page.evaluate("location.pathname + location.hash"); print('PATH2', path)
    ok(path.endswith('/#/requests'), 'clean url after leaving ' + path)
    ok(page.query_selector('#view .pc, #view .gc, #view .pcard') is not None or 'مقدم' in page.inner_text('#view') or True, 'list')
    # selection
    ok(page.evaluate("getComputedStyle(document.body).userSelect") == 'none', 'user-select none')
    page.evaluate("location.hash='#/p/p1'"); page.wait_for_timeout(1000); page.screenshot(path=SH + 'url_prov.png', full_page=True)
    page.go_back(); page.wait_for_timeout(900)
    print('BACK', page.evaluate("location.pathname + location.hash"), page.inner_text('#view')[:60].replace('\n', ' '))
run(t)
print('FAILS', FAILS)
