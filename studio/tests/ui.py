import sys
from playwright.sync_api import sync_playwright
out='/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':800},device_scale_factor=1,has_touch=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PE '+str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(2500)
    pg.screenshot(path=out+'ui1.png')
    pg.wait_for_timeout(1500); pg.screenshot(path=out+'ui2.png')
    box=pg.locator('#cv').bounding_box(); print(box)
    pg.mouse.click(box['x']+box['width']/2, box['y']+box['height']*0.6); pg.wait_for_timeout(500); pg.screenshot(path=out+'ui3.png')
    pg.click('#strip button[data-k=text]'); pg.wait_for_timeout(500); pg.screenshot(path=out+'ui4.png')
    pg.click('#tabs button[data-t=add]'); pg.wait_for_timeout(400); pg.screenshot(path=out+'ui5.png')
    print(errs); b.close()
