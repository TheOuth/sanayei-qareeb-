import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
def t(page, base):
    page.goto(base + '/garib/?api=' + base); page.wait_for_selector('.bnr img', timeout=8000)
    print('href1', page.get_attribute('.bnr-l0','href'))
    page.click('[data-bn="1"]'); page.wait_for_timeout(200)
    print('link on 2nd', page.query_selector('.bnr-l0') is not None)
    page.click('[data-go]'); page.wait_for_timeout(100)
    print('navbar', page.query_selector('#navbar') is not None)
_, e = run(t, width=390, height=700); print(e)
