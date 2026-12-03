import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from pw_helper import run
def t(page, base):
    page.goto(base + '/index.html?api=' + base); page.wait_for_selector('#boot', state='detached', timeout=8000)
    res = {'title': page.title(), 'menu': page.is_visible('#barMenu')}
    page.click('#barMenu'); page.wait_for_selector('#drawer.open'); page.wait_for_timeout(450); res['drawer'] = page.inner_text('#drawer')[:300]
    page.screenshot(path='/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/shell_drawer.png')
    return res
out, errs = run(t)
print(out); print('ERRORS', errs)
