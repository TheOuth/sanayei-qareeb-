import sys, os, base64, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = socketserver.TCPServer(('127.0.0.1',0), functools.partial(Q, directory=ROOT)); port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':430,'height':900}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(1200)
    sizes=sys.argv[3].split(',') if len(sys.argv)>3 else ['p']
    for lay in sys.argv[2].split(','):
        idxs=pg.evaluate(f"SQS.DATA.map((d,i)=>d.layout=='{lay}'?i:-1).filter(i=>i>=0).filter((x,k)=>k%37==0).slice(0,3)")
        for i in idxs:
            for sz in sizes:
                pg.evaluate(f"(()=>{{SQS.debug.st.aud=SQS.DATA[{i}].a;SQS.debug.st.size='{sz}';SQS.debug.go({i})}})()"); pg.wait_for_timeout(700)
                d=pg.evaluate("document.querySelector('#cv').toDataURL('image/png')")
                open(f'{OUT}/{lay}_{i}_{sz}.png','wb').write(base64.b64decode(d.split(',')[1]))
    print('ERR',errs); b.close()
