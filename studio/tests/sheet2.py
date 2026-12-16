import sys
from playwright.sync_api import sync_playwright
out='/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/'
sz=sys.argv[1] if len(sys.argv)>1 else 'p'; extra=sys.argv[2] if len(sys.argv)>2 else ''; name=sys.argv[3] if len(sys.argv)>3 else 'tp'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1500,'height':900}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.goto('http://localhost:8767/tests/sheet2.html?sz='+sz+'&'+extra); pg.wait_for_function('window.done',timeout=20000); pg.wait_for_timeout(300)
    pg.screenshot(path=out+name+'.png',full_page=True); print(errs); b.close()
