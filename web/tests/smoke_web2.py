import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
ROUTES = ['', 'service/plumbing', 'requests', 'location', 'login', 'register', 'forgot', 'about', 'update', 'legal/terms', 'legal/privacy', 'report', 'dash', 'me', 'edit', 'commission', 'notifications', 'name-change', 'contact-change/whatsapp', 'messages/admin', 'messages/changes', 'messages/services', 'badge/00000000-0000-0000-0000-000000000001', 'delete-account', 'p/00000000-0000-0000-0000-000000000001', 'zzz-unknown-page']
def t(page, base):
    page.goto(base + '/garib/?api=' + base)
    page.evaluate("()=>{localStorage.setItem('flutter.pid',JSON.stringify('00000000-0000-0000-0000-000000000001'));localStorage.setItem('flutter.token',JSON.stringify('tok'));localStorage.setItem('flutter.loc',JSON.stringify(JSON.stringify({lat:15.6,lng:32.5,city_id:'omdurman',label:'x',gps:false})))}")
    res = []
    for r in ROUTES:
        errs = []
        h = lambda e: errs.append(str(e))
        page.on('pageerror', h)
        page.goto(base + '/garib/' + r); page.wait_for_timeout(1300)
        txt = page.inner_text('#view').strip()
        res.append((r, page.evaluate('location.pathname'), len(txt), errs[:1]))
        page.remove_listener('pageerror', h)
    for x in res: print(x)
run(t, width=1000, height=800)
