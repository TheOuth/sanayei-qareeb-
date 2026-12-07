"""مساعد Playwright: يشغّل الخادم التجريبي ويفتح الصفحة ويجمع أخطاء وحدة التحكم.
استخدام:  from pw_helper import run;  run(lambda page, base: ...)   (مرّر viewport للهاتف افتراضيًا 390x800)"""
import subprocess, sys, os, time, socket, contextlib
HERE = os.path.dirname(os.path.abspath(__file__))
def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
@contextlib.contextmanager
def server():
    port = free_port(); pr = subprocess.Popen([sys.executable, os.path.join(HERE, 'mock_server.py'), str(port)], stdout=subprocess.PIPE)
    pr.stdout.readline(); time.sleep(.2)
    try: yield port
    finally: pr.terminate()
def run(fn, width=390, height=800, shots=None):
    from playwright.sync_api import sync_playwright
    errors = []
    with server() as port, sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width': width, 'height': height}, device_scale_factor=int(os.environ.get('DSF','1')), locale='ar'); page = ctx.new_page()
        if not os.environ.get('WANT3D'): ctx.add_init_script('window.NO3D=1')
        if not os.environ.get('WANTMISC'): page.route('**/js/misc.js*', lambda r: r.fulfill(status=200, content_type='application/javascript', body='window.SQ.hooks=window.SQ.hooks||{};'))
        page.on('console', lambda m: errors.append('console.%s: %s' % (m.type, m.text)) if m.type in ('error',) else None)
        page.on('pageerror', lambda e: errors.append('pageerror: %s' % e))
        # الخطوط الخارجية غير متاحة في بيئة الاختبار؛ نتجاهل أخطاءها
        page.route('**/fonts.googleapis.com/**', lambda r: r.abort()); page.route('**/fonts.gstatic.com/**', lambda r: r.abort())
        base = 'http://127.0.0.1:%d' % port
        out = fn(page, base)
        b.close()
    errors = [e for e in errors if 'fonts.g' not in e and 'ERR_FAILED' not in e]
    return out, errors
