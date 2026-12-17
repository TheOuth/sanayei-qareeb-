#!/usr/bin/env python3
"""خادم اختبار محلي: يقدّم ملفات web/ ويحاكي دوال Supabase RPC.
التشغيل:  python3 web/tests/mock_server.py PORT     ثم افتح  http://127.0.0.1:PORT/index.html?api=http://127.0.0.1:PORT
كل ملف web/tests/fx_*.py يعرّف HANDLERS = {'اسم_الدالة': lambda args, state: النتيجة} ويمكنه رمي MockError('code') لمحاكاة خطأ.
state قاموس مشترك بين الطلبات (لمحاكاة الحالة). الدوال غير المعرّفة تعيد null."""
import glob, importlib.util, json, os, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE = {}
class MockError(Exception):
    def __init__(self, code, status=400): self.code, self.status = code, status
HANDLERS = {}
def load():
    HANDLERS.clear()
    for f in sorted(glob.glob(os.path.join(ROOT, 'tests', 'fx_*.py'))):
        spec = importlib.util.spec_from_file_location(os.path.basename(f)[:-3], f); m = importlib.util.module_from_spec(spec)
        m.MockError = MockError; spec.loader.exec_module(m); HANDLERS.update(getattr(m, 'HANDLERS', {}))
MIME = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml'}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Access-Control-Allow-Headers', '*'); self.send_header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    def do_OPTIONS(self): self.send_response(204); self._cors(); self.end_headers()
    def do_GET(self):
        p = self.path.split('?')[0]
        if p.startswith('/sahla'): p = p[6:] or '/'
        if p.endswith('/'): p += 'index.html'
        fp = os.path.normpath(os.path.join(ROOT, p.lstrip('/')))
        if not fp.startswith(ROOT) or not os.path.isfile(fp):
            fp = os.path.join(ROOT, 'index.html') if ('.' not in os.path.basename(p) or os.path.basename(p) == 'index.html') else None
        if not fp or not os.path.isfile(fp): self.send_response(404); self.end_headers(); return
        b = open(fp, 'rb').read(); self.send_response(200); self.send_header('Content-Type', MIME.get(os.path.splitext(fp)[1], 'application/octet-stream')); self.send_header('Content-Length', str(len(b))); self._cors(); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0); raw = self.rfile.read(n) if n else b'{}'
        try: args = json.loads(raw or b'{}')
        except Exception: args = {}
        load()
        path = self.path.split('?')[0]; fn = path.rsplit('/', 1)[-1]
        LOG.append((fn, args))
        try:
            h = HANDLERS.get(fn); out = h(args, STATE) if h else None; code = 200
        except MockError as e: out, code = {'message': e.code}, e.status
        b = json.dumps(out, ensure_ascii=False).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self._cors(); self.end_headers(); self.wfile.write(b)
LOG = []
if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    print('mock on', port, flush=True); ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
