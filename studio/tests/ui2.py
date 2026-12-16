from playwright.sync_api import sync_playwright
out='/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':800},has_touch=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PE '+str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(2500)
    pg.screenshot(path=out+'u1.png')
    bx=pg.locator('#cv').bounding_box(); cx=bx['x']+bx['width']/2; cy=bx['y']+bx['height']*0.6
    # drag headline
    pg.mouse.move(cx,cy); pg.mouse.down(); pg.mouse.move(cx-30,cy-40,steps=6); pg.mouse.up(); pg.wait_for_timeout(300)
    # scale via br handle
    h=pg.locator('.hd[data-h=br]').bounding_box(); pg.mouse.move(h['x']+10,h['y']+10); pg.mouse.down(); pg.mouse.move(h['x']+50,h['y']+40,steps=6); pg.mouse.up(); pg.wait_for_timeout(300)
    # rotate
    h=pg.locator('.hd.rot').bounding_box(); pg.mouse.move(h['x']+10,h['y']+10); pg.mouse.down(); pg.mouse.move(h['x']+60,h['y']+30,steps=6); pg.mouse.up(); pg.wait_for_timeout(300)
    pg.screenshot(path=out+'u2.png')
    pg.click('#undo'); pg.click('#undo'); pg.wait_for_timeout(500); pg.screenshot(path=out+'u3.png')
    pg.click('#strip button[data-k=color]'); pg.wait_for_timeout(300); pg.screenshot(path=out+'u4.png')
    pg.click('#tabs button[data-t=add]'); pg.wait_for_timeout(300); pg.screenshot(path=out+'u5.png')
    pg.click('.addgrid button[data-a=ic]'); pg.wait_for_timeout(300); pg.screenshot(path=out+'u6.png')
    pg.click('.icgrid button >> nth=3'); pg.wait_for_timeout(300)
    pg.click('#tabs button[data-t=layers]'); pg.wait_for_timeout(300); pg.screenshot(path=out+'u7.png')
    pg.click('#tabs button[data-t=bg]'); pg.wait_for_timeout(300); pg.screenshot(path=out+'u8.png')
    pg.click('#exp'); pg.wait_for_timeout(300); pg.screenshot(path=out+'u9.png')
    print(errs); b.close()
