from playwright.sync_api import sync_playwright
out='/tmp/claude-0/-home-claude/14cf21fc-5852-52dc-ac35-13638de16135/scratchpad/'
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':800},has_touch=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PE '+str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.goto('http://localhost:8767/index.html'); pg.wait_for_timeout(2500)
    pg.screenshot(path=out+'g1.png')
    pg.click('#tabs button[data-t=layers]'); pg.wait_for_timeout(300)
    print(pg.eval_on_selector_all('.lr .nm','e=>e.map(x=>x.textContent)'))
    bx0=pg.locator('#cv').bounding_box()
    pg.locator('.lr [data-a=eye] >> nth=0').click(); pg.wait_for_timeout(300)
    pg.screenshot(path=out+'g2.png')
    bx1=pg.locator('#cv').bounding_box(); print(bx0,bx1)
    # bg pan test: set a bg image
    pg.evaluate("""()=>{var D=SQS.debug.D(); D.bg.img='logo'; D.bg.dim=0;}""")
    pg.click('#undo')
    print(errs); b.close()
