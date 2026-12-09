import sys, os, base64, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=sys.argv[1]; IMG=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT)); port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
def grab(pg,name):
    pg.wait_for_timeout(900); d=pg.evaluate("document.querySelector('#cv').toDataURL('image/png')"); open(f'{OUT}/{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
def pick(pg,i,sz='p'):
    a=pg.evaluate(f"SQS.DATA[{i}].a"); pg.click(f'#aud button[data-a={a}]')
    pg.evaluate(f"(()=>{{var t=document.querySelector('#tpl');t.value={i};t.dispatchEvent(new Event('change'));var z=document.querySelector('#size');z.value='{sz}';z.dispatchEvent(new Event('change'))}})()")
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':430,'height':900}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(1200)
    pg.set_input_files('#photo',IMG); pg.wait_for_timeout(500)
    pick(pg,1); grab(pg,'photo_layout')            # قالب سينمائي
    pick(pg,0); pg.select_option('#pmode','bg'); grab(pg,'bg_hub')   # خلفية في قالب المحور
    pick(pg,5); grab(pg,'bg_trio')
    pg.evaluate("document.querySelector('#pz').value=200;document.querySelector('#pz').dispatchEvent(new Event('input'))"); pg.evaluate("document.querySelector('#px').value=60;document.querySelector('#px').dispatchEvent(new Event('input'))"); grab(pg,'bg_trio_zoom')
    pg.select_option('#pmode','card'); grab(pg,'card_trio_zoom')
    print('ERR',errs); b.close()
