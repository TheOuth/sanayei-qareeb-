import sys, os, base64, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':400,'height':800}, has_touch=False)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(1200)
    def hit(i): return pg.evaluate(f"SQS.hits().filter(h=>h.id=='{i}')[0]")
    def center(i):
        box = pg.eval_on_selector('#cv','e=>{var r=e.getBoundingClientRect();return [r.left,r.top,r.width]}'); h=hit(i)
        k = box[2]/pg.evaluate("document.querySelector('#cv').width"); return box[0]+(h['x']+h['w']/2)*k, box[1]+(h['y']+h['h']/2)*k
    # 1) word colour
    pg.click('#tabs button[data-t=txt]'); pg.wait_for_timeout(300)
    pg.click('#headBox .words button >> nth=0'); pg.click('#headBox .wbar .sw1 >> nth=4'); pg.wait_for_timeout(300); pg.screenshot(path=f'{OUT}/a0.png'); pg.click('#headBox .wbar [data-a=cancel]'); pg.click('#headBox .words button >> nth=1'); pg.click('#headBox .wbar .sw1 >> nth=5'); pg.click('#headBox .wbar [data-a=ok]'); pg.wait_for_timeout(500); print('bar hidden', pg.is_hidden('#headBox .wbar'))
    pg.screenshot(path=f'{OUT}/a_words.png')
    # 2) drag icon with its backdrop, then double tap head
    pg.click('#tabs button[data-t=els]'); pg.wait_for_timeout(300); pg.screenshot(path=f'{OUT}/b_els.png')
    h0=hit('icon'); x,y=center('icon'); pg.mouse.move(x,y); pg.mouse.down(); pg.mouse.move(x,y+50,steps=5); pg.mouse.up(); pg.wait_for_timeout(500)
    print('icon moved', hit('icon')['y']-h0['y'])
    # 3) uncheck chip0
    pg.uncheck('#elList input[data-v=cta]'); pg.wait_for_timeout(500)
    print('cta hid', hit('cta')['hid'])
    # 4) double tap head
    x,y=center('head'); pg.mouse.click(x,y); pg.mouse.click(x,y); pg.wait_for_timeout(500)
    print('sheet open', pg.is_visible('#esheet'))
    pg.click('#esheet .words button >> nth=1'); pg.click('#esheet .wbar .sw1 >> nth=2'); pg.click('#esheet .wbar [data-a=ok]'); pg.wait_for_timeout(300)
    y0=hit('head')['y']; pg.click('#nstep [data-n="16"]'); pg.click('.nudge .pad [data-d=d]'); pg.wait_for_timeout(300); y1=hit('head')['y']
    pg.click('#nstep [data-n="1"]'); pg.click('.nudge .pad [data-d=d]'); pg.wait_for_timeout(300); y2=hit('head')['y']
    bb=pg.locator('.nudge .pad [data-d=r]').bounding_box(); pg.mouse.move(bb['x']+10,bb['y']+10); pg.mouse.down(); pg.wait_for_timeout(1200); pg.mouse.up(); pg.wait_for_timeout(300)
    print('nudge 16px', y1-y0, '1px', y2-y1, 'x after hold', pg.evaluate("SQS.debug.st.fields[SQS.debug.st.idx].off.head.x*document.querySelector('#cv').width"))
    pg.screenshot(path=f'{OUT}/c_sheet.png')
    pg.click('#shX')
    # 5) icon sheet + pick icon + scale
    pg.click('#tabs button[data-t=els]'); pg.click('#elList button[data-e=icon]'); pg.wait_for_timeout(400)
    pg.click('#shPick'); pg.click('#shGrid button >> nth=5'); pg.wait_for_timeout(500)
    pg.fill('#eS','60'); pg.dispatch_event('#eS','input'); pg.wait_for_timeout(500)
    pg.screenshot(path=f'{OUT}/d_icon.png')
    print('icon scale hit w', hit('icon')['w'])
    # 6) photo + back text
    pg.click('#shX'); pg.click('#tabs button[data-t=img]')
    pg.set_input_files('#photo', os.path.join(ROOT,'assets/logo.png')); pg.wait_for_timeout(600)
    pg.click('#tabs button[data-t=els]'); pg.click('#elList button[data-e=head]'); pg.wait_for_timeout(400); pg.check('#shBack'); pg.wait_for_timeout(600)
    pg.screenshot(path=f'{OUT}/e_back.png')
    print('ERR', errs); b.close()
