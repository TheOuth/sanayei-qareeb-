import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
def t(page, base):
    page.goto(base + '/garib/p/?id=00000000-0000-0000-0000-000000000001&api=' + base)
    page.wait_for_selector('text=طلب الخدمة', timeout=8000)
    page.click('button:has-text("طلب الخدمة")'); page.wait_for_timeout(300); page.click('[data-sv]'); page.wait_for_selector('.dlg', timeout=5000)
    print(page.inner_text('.dlg').replace('\n',' | ')); page.screenshot(path='/tmp/claude-0/sf.png')
    page.screenshot(path='/tmp/claude-0/sf.png')
_, e = run(t, width=390, height=700); print(e)
