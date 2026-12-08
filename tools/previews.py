"""Render clean scene stills (no page text) for the chooser cards.
usage: python3 tools/previews.py OUTDIR site:s[:t] ...   e.g. physics:3 temple:0 space:8
The optional :t waits t extra seconds (to catch a moment in an animation)."""
import sys, os, time, http.server, threading, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'dist')
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
jobs = [a.split(':') for a in sys.argv[2:]]

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
HIDE = "#story,.nav,.rail,.deco,.scrim,.grain,.progress-top,.loader,.cursor,.menu{display:none!important}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True,
                          args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pages = {}
    for job in jobs:
        site, s = job[0], float(job[1])
        extra = float(job[2]) if len(job) > 2 else 0
        for other in [k for k in pages if k != site]:      # one live scene at a time
            pages.pop(other).context.close()
        if site not in pages:
            ctx = b.new_context(viewport={'width': 820, 'height': 1025}, device_scale_factor=1.5)
            pg = ctx.new_page()
            pg.add_init_script("window.__keepBloom = true")
            pg.goto(f'http://127.0.0.1:{port}/{site}/index.html?nogate', timeout=120000)
            pg.wait_for_function("document.body.classList.contains('is-ready')", timeout=120000)
            pg.add_style_tag(content=HIDE)
            pages[site] = pg
        pg = pages[site]
        pg.evaluate(f"() => {{ const st = __pro.stage.state; st.s = {s}; __pro.ui.story.read = () => ({{ s: {s}, p: 0.5 }}); }}")
        time.sleep(3.0 + extra)
        name = f"{out}/{site}_{str(s).replace('.', '_')}_{int(extra*10)}.png"
        pg.screenshot(path=name)
        print('saved', name)
    b.close()
srv.shutdown()
