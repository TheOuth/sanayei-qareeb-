import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
FAILS = []; CALLS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    api = base + '/rest/v1/rpc/'
    page.add_init_script('window.__RC=1')
    page.on('request', lambda r: CALLS.append(r.url.rsplit('/', 1)[1]) if '/rpc/' in r.url else None)
    n = lambda f: CALLS.count(f)
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('.hero', timeout=8000)
    page.evaluate("fetch('%s_fx_defaults',{method:'POST',body:'{}'})" % api)
    page.evaluate("()=>{localStorage.setItem('flutter.loc',JSON.stringify(JSON.stringify({lat:15.6,lng:32.5,city_id:'omdurman',label:'x',gps:false})))}")
    page.reload(); page.wait_for_selector('.hero', timeout=8000); page.wait_for_timeout(600)
    page.click('[data-tab="1"]'); page.wait_for_selector('.gc', timeout=8000)
    page.evaluate("document.body.style.minHeight='3000px'"); page.evaluate("window.scrollTo(0,400)"); page.wait_for_timeout(200)
    c0 = n('get_provider'); n0 = n('nearby_providers')
    page.click('.gc >> nth=0'); page.wait_for_selector('.pv, #view .pst, #view', timeout=5000); page.wait_for_timeout(900)
    ok(n('get_provider') == c0 + 1, 'first provider visit fetches')
    page.go_back(); page.wait_for_timeout(1500)
    y = page.evaluate("window.pageYOffset"); print('Y after back', y)
    page.go_forward(); page.wait_for_timeout(900)
    ok(n('get_provider') == c0 + 1, 'second provider visit uses cache (no new get_provider)')
    page.evaluate("SQ.rpc('add_review',{})").catch if False else None
    try: page.evaluate("SQ.rpc('add_review',{p_id:'x'}).catch(function(){})")
    except Exception: pass
    page.wait_for_timeout(400); page.evaluate("SQ.go('/')"); page.wait_for_timeout(300)
    ok(page.evaluate("SQ.clearCache && true"), 'clearCache exists')
run(t)
print('FAILS', FAILS)
