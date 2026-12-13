import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
def t(page, base):
    page.goto(base + '/garib/?api=' + base); page.wait_for_selector('.bnr img', timeout=8000)
    page.evaluate("window.__r=null; SQ.U ? 0 : 0")
    ok = page.evaluate("typeof (window.SQ&&SQ.U&&SQ.U.safetyConfirm)")
    print('safetyConfirm', ok)
    page.goto(base + '/garib/update?api=' + base); page.wait_for_selector('.up', timeout=8000)
    print('btns', page.eval_on_selector_all('.up-b', 'e=>e.map(x=>x.className+"|"+x.innerText.replace(/\\n/g," "))'))
_, e = run(t, width=390, height=700); print(e)
