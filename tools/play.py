"""Functional checks: walking, collisions, click-to-walk across rooms, interactions."""
import os, time, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(__file__), '..', 'dist')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
logs = []
def pos(pg): return pg.evaluate("() => ({x: +window.__pw.player.pos.x.toFixed(2), z: +window.__pw.player.pos.z.toFixed(2)})")
def ok(name, cond, extra=''): print(('PASS ' if cond else 'FAIL ') + name, extra)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1100, 'height': 700})
    pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}') if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    pg.goto(f'http://127.0.0.1:{port}/' + os.environ.get('PAGE', 'index.html'))
    pg.wait_for_function("!document.getElementById('enter').disabled", timeout=90000)
    pg.click('#enter'); time.sleep(3)
    # 1. keyboard walk north from the yard
    a = pos(pg); pg.keyboard.down('KeyW'); time.sleep(1.2); pg.keyboard.up('KeyW'); time.sleep(0.3); bpos = pos(pg)
    ok('keyboard moves player north', bpos['z'] < a['z'] - 1, f"{a} -> {bpos}")
    # 2. wall collision: walk into the facade away from the door
    pg.evaluate("() => window.__pw.player.teleport(-12, 11.5, Math.PI)")
    pg.keyboard.down('KeyW'); time.sleep(1.5); pg.keyboard.up('KeyW'); c = pos(pg)
    ok('facade wall blocks', c['z'] > 9.3, str(c))
    # 3. path from the yard into the college room (through door + hall + college door)
    pg.evaluate("() => window.__pw.player.teleport(-2, 18, Math.PI)")
    r = pg.evaluate("""() => { const pw = window.__pw; const pts = pw.nav.findPath(-2, 18, 19, -6); if (!pts) return null; pw.player.setPath(pts); return pts.length; }""")
    ok('path found yard -> college', r is not None, f'waypoints={r}')
    for i in range(90):
        time.sleep(0.5)
        q = pos(pg)
        if abs(q['x'] - 19) < 0.6 and abs(q['z'] + 6) < 0.6: break
    q = pos(pg); ok('arrived in college', abs(q['x'] - 19) < 0.8 and abs(q['z'] + 6) < 0.8, str(q))
    room = pg.evaluate("() => document.getElementById('room-name').textContent"); ok('room label college', 'College' in room, room)
    # 4. interact with laptop via E
    pg.evaluate("() => window.__pw.player.teleport(10.0, -4.4, -Math.PI/2)"); time.sleep(0.6)
    pg.keyboard.press('KeyE'); time.sleep(0.6)
    title = pg.evaluate("() => document.getElementById('panel-title').textContent")
    link = pg.evaluate("() => document.querySelector('#panel-body a')?.href")
    ok('college laptop opens CV panel', title == 'Curriculum Vitae' and 'cv.pdf' in (link or ''), f'{title} {link}')
    pg.keyboard.press('Escape'); time.sleep(0.3)
    # 5. secret door
    pg.evaluate("() => window.__pw.player.teleport(22.9, -7, -Math.PI/2)"); time.sleep(0.6)
    pg.keyboard.press('KeyE'); time.sleep(0.5); pg.keyboard.press('Escape')
    for i in range(40):
        time.sleep(0.5)
        opened = pg.evaluate("() => !!window.__pw.world.secretOpen && !window.__pw.world.colliders.find(c => c.tag === 'secret-door').enabled")
        if opened: break
    ok('secret door opens', opened)
    pg.keyboard.down('KeyD'); time.sleep(1.6); pg.keyboard.up('KeyD'); q = pos(pg)
    room = pg.evaluate("() => document.getElementById('room-name').textContent")
    ok('walk into secret room', q['x'] > 24.5 and 'future' in room.lower(), f'{q} {room}')
    # 6. kick ball into stumps
    pg.evaluate("() => { const b = window.__pw.world.kickBall; window.__pw.player.teleport(b.x + 1.2, b.z, -Math.PI/2); window.__pw.player.setPath([{x: b.x - 1.5, z: b.z}]); }")
    howz = pg.evaluate("() => new Promise(r => { window.__pw.world.events.addEventListener('howzat', () => r(true)); setTimeout(() => r(false), 9000); })") if False else None
    pg.evaluate("() => { window.__howz = false; window.__pw.world.events.addEventListener('howzat', () => window.__howz = true); }")
    time.sleep(3.5)
    ok('ball hits stumps (HOWZAT)', pg.evaluate("() => window.__howz"), str(pg.evaluate("() => ({x: window.__pw.world.kickBall.x.toFixed(2), z: window.__pw.world.kickBall.z.toFixed(2)})")))
    # 7. talk to Pitch, dialog completes
    pg.evaluate("() => window.__pw.player.teleport(2.4, -0.8, Math.PI)"); time.sleep(0.6)
    pg.keyboard.press('KeyE'); time.sleep(2.5)
    txt = pg.evaluate("() => document.getElementById('dlg-text').textContent")
    ok('dialog types full line', txt.startswith('Hey there') and txt.endswith('childhood.'), txt[:60])
    pg.keyboard.press('KeyE'); time.sleep(0.3); pg.keyboard.press('KeyE'); time.sleep(2.5); pg.keyboard.press('KeyE'); time.sleep(0.4)
    ok('dialog closes', pg.evaluate("() => document.getElementById('dialog').hidden"))
    # 8. lamp toggle
    on0 = pg.evaluate("() => window.__pw.world.lamps.map(l => l.on)")
    pg.evaluate("() => window.__pw.player.teleport(-8.3, -12.2, Math.PI)"); time.sleep(0.6)
    pg.keyboard.press('KeyE'); time.sleep(0.3)
    on1 = pg.evaluate("() => window.__pw.world.lamps.map(l => l.on)")
    ok('lamp toggles', on0 != on1, f'{on0} -> {on1}')
    # 9. click-to-walk via mouse on the floor
    pg.evaluate("() => window.__pw.player.teleport(-2, 5, Math.PI)"); time.sleep(0.8)
    pg.mouse.click(300, 450); time.sleep(3.5); q = pos(pg)
    ok('mouse click walks', abs(q['x'] + 2) > 1 or abs(q['z'] - 5) > 1, str(q))
    # 10. map travel
    pg.keyboard.press('KeyM'); time.sleep(0.5)
    pg.evaluate("() => document.querySelector('#map-svg .room[data-room=childhood]').dispatchEvent(new MouseEvent('click', {bubbles: true}))"); time.sleep(1.2)
    room = pg.evaluate("() => document.getElementById('room-name').textContent"); ok('map travel to childhood', 'Childhood' in room, room)
    # 11. (v2) lab and game room panels
    if 'v2' in os.environ.get('PAGE', ''):
        for iid, want in [('lab-cpv', 'CP violation'), ('lab-belle2', 'Belle II'), ('lab-thesis', 'thesis'), ('game-pc', 'Games')]:
            pg.evaluate(f"() => {{ const it = window.__pw.world.interactables.find(i => i.id === '{iid}'); window.__pw.player.teleport(it.x, it.z, Math.PI); }}"); time.sleep(0.9)
            pg.keyboard.press('KeyE'); time.sleep(0.7)
            t = pg.evaluate("() => document.getElementById('panel-wrap').hidden ? '' : document.getElementById('panel-title').textContent")
            ok(f'{iid} opens', want.lower() in t.lower(), t)
            pg.keyboard.press('Escape'); time.sleep(0.3)
        room = pg.evaluate("() => document.getElementById('room-name').textContent"); ok('room label game', 'Game' in room, room)
    print(json.dumps(pg.evaluate("() => ({found: document.getElementById('count').textContent, total: document.getElementById('total').textContent})")))
    b.close()
srv.shutdown()
for l in logs:
    if 'GPU stall' in l or '404' in l: continue
    print(l)
