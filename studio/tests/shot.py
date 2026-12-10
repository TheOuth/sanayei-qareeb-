import sys, os, base64, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
step = int(sys.argv[2]) if len(sys.argv)>2 else 1   # كل step-قالب
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':430,'height':900})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(1200)
    n = pg.evaluate("SQS.DATA.length")
    for i in range(0,n,step):
        for sz in ['p']:
            pg.evaluate(f"(()=>{{SQS.debug.st.aud=SQS.DATA[{i}].a;SQS.debug.go({i})}})()")
            pg.click(f'#sizes button[data-z={sz}]'); pg.wait_for_timeout(500)
            d = pg.evaluate("document.querySelector('#cv').toDataURL('image/png')")
            open(f'{OUT}/t{i}{sz}.png','wb').write(base64.b64decode(d.split(',')[1]))
    pg.screenshot(path=f'{OUT}/ui.png')
    pg.evaluate('SQS.debug.go(0)'); pg.click('#tabs button[data-t=tpl]'); pg.wait_for_timeout(300); pg.screenshot(path=f'{OUT}/ui_tpl.png')
    for t in ['txt','img','look']:
        pg.click(f'#tabs button[data-t={t}]'); pg.wait_for_timeout(200); pg.screenshot(path=f'{OUT}/ui_{t}.png')
    # اختبار السحب
    pg.click('#tabs button[data-t=tpl]'); pg.evaluate("SQS.debug.go(0)"); pg.wait_for_timeout(600)
    box = pg.eval_on_selector('#cv','e=>{var r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
    hit = pg.evaluate("SQS.hits().filter(h=>h.id=='head')[0]")
    k = box[2]/pg.evaluate("document.querySelector('#cv').width")
    sx, sy = box[0]+(hit['x']+hit['w']/2)*k, box[1]+(hit['y']+hit['h']/2)*k
    pg.mouse.move(sx,sy); pg.mouse.down(); pg.mouse.move(sx,sy+60,steps=5); pg.mouse.up(); pg.wait_for_timeout(500)
    h2 = pg.evaluate("SQS.hits().filter(h=>h.id=='head')[0]")
    print('drag dy canvas px:', h2['y']-hit['y'])
    pg.screenshot(path=f'{OUT}/ui_drag.png')
    pg.click('#tabs button[data-t=els]'); pg.click('#elList button[data-e=icon]'); pg.fill('#eR','-20'); pg.dispatch_event('#eR','input'); pg.click('.dpad button[data-d=u]'); pg.click('#elList button[data-e=cta]'); pg.click('#eHide'); pg.wait_for_timeout(500)
    pg.screenshot(path=f'{OUT}/ui_els.png')
    pg.click('#gear'); pg.wait_for_timeout(400); pg.screenshot(path=f'{OUT}/ui_set.png', full_page=False)
    pg.click('#back')
    print('ERR', errs)
    b.close()
