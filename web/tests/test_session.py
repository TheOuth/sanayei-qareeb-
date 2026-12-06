import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
FAILS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('.hero', timeout=8000)
    # كما تكتب بوابة سبيل / Flutter: flutter.<key> بقيمة JSON نصية
    page.evaluate("""()=>{localStorage.setItem('flutter.aid',JSON.stringify('acc1'));localStorage.setItem('flutter.atoken',JSON.stringify('at1'));localStorage.setItem('flutter.pid',JSON.stringify('p1'));localStorage.setItem('flutter.token',JSON.stringify('t1'));localStorage.setItem('flutter.a_name',JSON.stringify('أحمد'))}""")
    page.reload(); page.wait_for_selector('.hero', timeout=8000); page.wait_for_timeout(800)
    ok(page.evaluate("SQ.store.loggedIn") is True, 'portal session -> loggedIn')
    ok(page.evaluate("SQ.store.pid") == 'p1' and page.evaluate("SQ.store.aName") == 'أحمد', 'values decoded')
    page.evaluate("SQ.store.set('last_phone','0912345678')")
    ok(page.evaluate("localStorage.getItem('flutter.last_phone')") == '"0912345678"', 'written in flutter format')
    page.evaluate("SQ.store.set('store_seen', 1700000000000)")
    ok(page.evaluate("localStorage.getItem('flutter.store_seen')") == '1700000000000', 'numeric key stays number')
    page.evaluate("SQ.store.set('onboarded_v1','true')"); ok(page.evaluate("localStorage.getItem('flutter.onboarded_v1')") == 'true', 'bool key')
    page.evaluate("SQ.store.signOut && SQ.store.signOut()"); ok(page.evaluate("SQ.store.loggedIn") is False, 'signOut clears')
    ok(page.evaluate("localStorage.getItem('flutter.pid')") is None, 'flutter.pid removed')
run(t)
print('FAILS', FAILS)
