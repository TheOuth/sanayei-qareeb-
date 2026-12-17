import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
OUT = '/tmp/claude-0/s7'; os.makedirs(OUT, exist_ok=True)
def t(page, base):
    api = '&api=' + base
    page.goto(base + '/sahla/?u=mohamed99' + api); page.wait_for_selector('.phero', timeout=10000)
    page.screenshot(path=OUT + '/hero.png')
    page.click('.kp.kl >> nth=3'); page.wait_for_selector('.gl img', timeout=8000); page.wait_for_timeout(3400)
    print('GAL', page.inner_text('#glN')); page.screenshot(path=OUT + '/gal.png')
    page.evaluate("()=>{localStorage.setItem('flutter.pid',JSON.stringify('00000000-0000-0000-0000-000000000001'));localStorage.setItem('flutter.token',JSON.stringify('tok'))}")
    page.goto(base + '/sahla/contact-change/birth?api=' + base); page.wait_for_selector('#ccV', timeout=8000); page.screenshot(path=OUT + '/birth.png')
    page.goto(base + '/sahla/?api=' + base); page.wait_for_selector('.hero'); page.evaluate("window.scrollTo(0,99999)"); page.wait_for_timeout(300); page.screenshot(path=OUT + '/home_foot.png')
    print('SVC', page.locator('.st').count())
_, errs = run(t, width=390, height=800)
print(errs)
