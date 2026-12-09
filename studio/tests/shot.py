import sys, os, base64, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
H = functools.partial(Q, directory=ROOT)
srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
only = sys.argv[2:] 
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':430,'height':900})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(1200)
    n = pg.evaluate("SQS.DATA.length")
    for i in range(n):
        for sz in ['p','s','l']:
            if only and f'{i}{sz}' not in only: continue
            a = pg.evaluate(f"SQS.DATA[{i}].a")
            pg.click(f'#aud button[data-a={a}]')
            pg.evaluate(f"(()=>{{var t=document.querySelector('#tpl');t.value={i};t.dispatchEvent(new Event('change'));var z=document.querySelector('#size');z.value='{sz}';z.dispatchEvent(new Event('change'))}})()")
            pg.wait_for_timeout(900)
            d = pg.evaluate("document.querySelector('#cv').toDataURL('image/png')")
            open(f'{OUT}/t{i}{sz}.png','wb').write(base64.b64decode(d.split(',')[1]))
    pg.screenshot(path=f'{OUT}/ui.png', full_page=False)
    print('ERR', errs)
    b.close()
