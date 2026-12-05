import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
FAILS = []
def ok(c, m):
    if not c: FAILS.append(m); print('FAIL', m)
def t(page, base):
    urls = []
    page.on('framenavigated', lambda f: urls.append(f.url.replace(base, '')) if f == page.main_frame else None)
    page.add_init_script("window.__u=[];(function(){var o=history.replaceState,p=history.pushState;history.replaceState=function(a,b,u){window.__u.push('R '+u);return o.apply(this,arguments)};history.pushState=function(a,b,u){window.__u.push('P '+u);return p.apply(this,arguments)};window.addEventListener('hashchange',function(){window.__u.push('H '+location.hash)})})()")
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('.hero', timeout=8000)
    page.evaluate("()=>{localStorage.setItem('loc',JSON.stringify({lat:15.6,lng:32.5,city_id:'omdurman',label:'x',gps:false}))}")
    page.evaluate("fetch('%s/rest/v1/rpc/_fx_defaults',{method:'POST',body:'{}'})" % base)
    page.reload(); page.wait_for_selector('.hero', timeout=8000); page.wait_for_timeout(600); page.click('[data-tab="1"]'); page.wait_for_selector('.gc', timeout=8000); page.wait_for_timeout(500)
    page.evaluate("window.__u=[]"); page.click('.gc >> nth=0'); page.wait_for_timeout(1200)
    log = page.evaluate("window.__u"); print('CARD', log, page.evaluate('location.pathname+location.hash'))
    ok(page.evaluate('location.pathname').endswith('/mohamed1') and page.evaluate('location.hash') == '', 'card -> username url')
    # direct link
    page.goto(base + '/index.html?u=mohamed1&api=' + base); page.wait_for_timeout(1500)
    print('DIRECT', page.evaluate("window.__u"), page.evaluate('location.pathname+location.hash'), page.inner_text('#barTitle'))
    ok('#/p/' not in ''.join(page.evaluate("window.__u")) and page.evaluate('location.hash') == '', 'direct no id url')
    ok(page.inner_text('#barTitle') == 'مقدم الخدمة', 'direct shows provider')
run(t)
print('FAILS', FAILS)
