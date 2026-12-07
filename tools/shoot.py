"""Headless screenshots of the world for visual QA.
usage: python3 tools/shoot.py [outdir] [width] [height] [shots...]
shots: yard hall childhood school college secret map panel dialog
"""
import sys, os, time, json, subprocess, http.server, threading, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(__file__), '..', 'dist')
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1280
H = int(sys.argv[3]) if len(sys.argv) > 3 else 800
shots = sys.argv[4:] or ['yard', 'hall', 'childhood', 'school', 'college', 'secret']
os.makedirs(out, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

POS = {
    'yard': (-8, 19, 3.14159),
    'hall': (-6, 4.5, 3.14159),
    'childhood': (-19, -5, 3.14159),
    'school': (-2, -4, 3.14159),
    'college': (16, -3, 3.14159),
    'secret': (27.5, -5, 3.14159),
    'lab': (31, 3.6, 3.14159),
    'game': (-35, 4.2, 3.14159),
}

logs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True,
                          args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'])
    mobile = W < 600
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=mobile, is_mobile=mobile)
    pg = ctx.new_page()
    pg.add_init_script("window.__pwKeepBloom = true")
    pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    t0 = time.time()
    pg.goto(f'http://127.0.0.1:{port}/' + os.environ.get('PAGE', 'index.html'))
    pg.wait_for_function("document.getElementById('enter') && !document.getElementById('enter').disabled", timeout=90000)
    print('loaded in %.1fs' % (time.time() - t0))
    pg.screenshot(path=f'{out}/00_loader.png')
    pg.click('#enter')
    time.sleep(3.2)
    for s in shots:
        if s in POS:
            x, z, f = POS[s]
            if s == 'secret':
                pg.evaluate("() => { const w = window.__pw.world; const it = w.interactables.find(i => i.id === 'college-secret'); it.onInteract(it); }")
                time.sleep(2.0)
            pg.evaluate(f"() => {{ window.__pw.player.teleport({x}, {z}, {f}); window.__pw.cam.target.set({x}, 0, {z}); }}")
            time.sleep(1.6)
            pg.screenshot(path=f'{out}/{s}.png')
        elif s == 'map':
            pg.keyboard.press('KeyM'); time.sleep(0.6)
            pg.screenshot(path=f'{out}/map.png'); pg.keyboard.press('Escape'); time.sleep(0.3)
        elif s.startswith('panel:'):
            pid = s.split(':', 1)[1]
            pg.evaluate(f"() => window.__pw.ui.openPanel('{pid}')"); time.sleep(0.6)
            pg.screenshot(path=f'{out}/panel_{pid}.png'); pg.keyboard.press('Escape'); time.sleep(0.3)
        elif s.startswith('npc:'):
            key = s.split(':', 1)[1]
            pg.evaluate(f"() => {{ const w = window.__pw.world; const it = w.interactables.find(i => i.id === 'npc-{key}'); window.__pw.interact(it); }}")
            time.sleep(2.5)
            pg.screenshot(path=f'{out}/npc_{key}.png'); pg.keyboard.press('Escape'); time.sleep(0.3)
        elif s == 'text':
            pg.click('#btn-text'); time.sleep(0.6)
            pg.screenshot(path=f'{out}/text.png'); pg.keyboard.press('Escape'); time.sleep(0.3)
        elif s.startswith('at:'):
            # at:name:x:z:zoom
            _, name, x, z, zoom = s.split(':')
            pg.evaluate(f"() => {{ window.__pw.player.teleport({x}, {z}, 3.14159); window.__pw.cam.target.set({x}, 0, {z}); window.__pw.cam.zoom = {zoom}; }}")
            time.sleep(1.6)
            pg.screenshot(path=f'{out}/{name}.png')
            pg.evaluate("() => { window.__pw.cam.zoom = 1; }")
    info = pg.evaluate("""() => ({
        calls: window.__pw.renderer.info.render.calls,
        tris: window.__pw.renderer.info.render.triangles,
        geos: window.__pw.renderer.info.memory.geometries,
        tex: window.__pw.renderer.info.memory.textures,
        inter: window.__pw.world.interactables.length,
        colliders: window.__pw.world.colliders.length,
    })""")
    print(json.dumps(info))
    b.close()
srv.shutdown()
for l in logs:
    print(l)
