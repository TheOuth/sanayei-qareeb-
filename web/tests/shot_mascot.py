import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
SH = '/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shots_mascot/'
os.makedirs(SH, exist_ok=True)
def t(page, base):
    page.set_viewport_size({'width': 390, 'height': 780})
    page.goto(base + '/index.html?api=' + base + '#/'); page.wait_for_selector('.hero', timeout=8000)
    page.evaluate("location.hash='#/login'"); page.wait_for_selector('.mas svg', timeout=6000); page.wait_for_timeout(700)
    def shot(n): page.wait_for_timeout(500); page.screenshot(path=SH + n + '.png', clip={'x': 0, 'y': 40, 'width': 390, 'height': 420})
    shot('1_idle')
    page.click('#lgPh'); page.keyboard.type('9123', delay=30); shot('2_typing_short')
    page.keyboard.type('45678', delay=30); shot('3_typing_long')
    page.click('#lgPw'); page.keyboard.type('secret1', delay=30); shot('4_password_covered')
    page.click('[data-eye]'); shot('5_peek')
    page.click('#lgGo'); page.wait_for_timeout(900); shot('6_after_submit')
    page.evaluate("document.querySelector('.mas').classList.add('sad')"); 
    print('ok')
run(t)
