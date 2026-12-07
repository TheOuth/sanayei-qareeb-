import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots3d/'
os.makedirs(SH, exist_ok=True)
def t(page, base):
    logs=[]; page.on('console', lambda m: logs.append(m.text)); page.on('pageerror', lambda e: logs.append('ERR '+str(e)))
    page.set_viewport_size({'width': 390, 'height': 780})
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('.hero', timeout=8000)
    page.evaluate("location.hash='#/login'"); page.wait_for_selector('.mas', timeout=6000); page.wait_for_timeout(2500)
    print('g3', page.evaluate("document.querySelector('.mas').className"), logs[-5:])
    def shot(n): page.wait_for_timeout(900); page.screenshot(path=SH + n + '.png', clip={'x': 0, 'y': 40, 'width': 390, 'height': 330})
    shot('1_idle')
    page.click('#lgPh'); page.keyboard.type('912345', delay=30); shot('2_typing')
    page.click('#lgPw'); page.keyboard.type('secret1', delay=30); shot('3_covered')
    page.click('[data-eye]'); shot('4_peek')
    page.evaluate("document.querySelector('#lgPh').focus()"); 
    print(logs[-5:])
os.environ['WANT3D']='1'
run(t)
