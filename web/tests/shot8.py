import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
def t(page, base):
    page.goto(base + '/garib/?api=' + base); page.wait_for_selector('.bnr img', timeout=8000)
    page.screenshot(path='/tmp/claude-0/bn1.png')
    a = page.get_attribute('#bnI','src')[-30:]
    page.click('[data-bn="1"]'); page.wait_for_timeout(200)
    print('changed', a != page.get_attribute('#bnI','src')[-30:])
_, e = run(t, width=390, height=700); print(e)
