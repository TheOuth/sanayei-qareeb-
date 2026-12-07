import sys, os
sys.path.insert(0, os.path.dirname(__file__))
os.environ.setdefault('WANT3D','1')
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_int/'
os.makedirs(SH, exist_ok=True)
def t(page, base):
    logs=[]; page.on('pageerror', lambda e: logs.append('ERR '+str(e)))
    page.set_viewport_size({'width': 390, 'height': 780})
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('.hero', timeout=8000)
    page.evaluate("location.hash='#/login'"); page.wait_for_selector('.mas', timeout=6000); page.wait_for_timeout(2600)
    def shot(n, w=900): page.wait_for_timeout(w); page.screenshot(path=SH + n + '.png', clip={'x': 0, 'y': 40, 'width': 390, 'height': 330})
    shot('1_greet', 0)
    page.locator('.mas canvas:visible, .mas svg:visible').first.click(position={'x':100,'y':70}); shot('2_tap', 700)
    page.click('#lgPh'); page.keyboard.type('912345678', delay=20); shot('3_phone_ok', 500)
    page.click('#lgPw'); page.keyboard.type('wrong123', delay=20); shot('4_cover', 800)
    page.click('#lgGo'); shot('5_oops', 500); shot('5b_oops', 500)
    for _ in range(5): page.locator('.mas canvas:visible, .mas svg:visible').first.click(position={'x':100,'y':70}); page.wait_for_timeout(120)
    shot('6_laugh', 150)
    print('errs', logs)
run(t)
