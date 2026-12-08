"""Headless screenshots of the cinematic sites, one per chapter.
usage: PAGE=physics/index.html python3 tools/shoot_pro.py OUTDIR [W] [H] [chapters...]
chapters: numbers (0-8), or fractional story positions like 2.5; 'all' = 0..8
"""
import sys, os, time, http.server, threading, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'dist')
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/pro'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1440
H = int(sys.argv[3]) if len(sys.argv) > 3 else 900
shots = sys.argv[4:] or ['all']
if shots == ['all']:
    shots = [str(i) for i in range(9)]
os.makedirs(out, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
logs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True,
                          args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'])
    mobile = W < 700
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile)
    pg = ctx.new_page()
    pg.add_init_script("window.__keepBloom = true")
    pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    t0 = time.time()
    pg.goto(f'http://127.0.0.1:{port}/' + os.environ.get('PAGE', 'physics/index.html') + '?nogate')
    pg.wait_for_function("document.body.classList.contains('is-ready')", timeout=90000)
    print('ready in %.1fs' % (time.time() - t0))
    time.sleep(2.5)
    for s in shots:
        target = float(s)
        # scroll so the story position equals `target`, then snap the smoothing
        pg.evaluate(f"""() => {{
            const secs = [...document.querySelectorAll('.ch')];
            const t = {target}; const i = Math.min(secs.length - 1, Math.floor(t)), f = t - i;
            const c = (k) => secs[k].offsetTop + secs[k].offsetHeight / 2 - innerHeight / 2;
            const y = i < secs.length - 1 ? c(i) + (c(i + 1) - c(i)) * f : c(i);
            document.documentElement.style.scrollBehavior = 'auto';
            window.scrollTo(0, Math.max(0, y));
        }}""")
        time.sleep(0.4)
        pg.evaluate("() => { const st = window.__pro.stage.state, r = window.__pro.ui.story.read(); st.s = r.s; st.p = r.p; }")
        time.sleep(float(os.environ.get('WAIT', '2.6')))
        s_now = pg.evaluate("() => window.__pro.stage.state.s.toFixed(2)")
        name = s.replace('.', '_')
        pg.screenshot(path=f'{out}/ch{name}.png')
        print('shot', s, 'story', s_now)
    b.close()
srv.shutdown()
for l in logs:
    if 'GPU stall' in l or 'GL Driver' in l:
        continue
    print(l)
