# (1.105.2) Right-clicks bobbing back and forth over the hero: every one must become a move (Ko Ko saw some lost: a
# faded banner over the screen caught them). Run: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 -I tools/playtest/move_clicks.py [map]
import pathlib, mimetypes, json, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path('/home/claude/afterwish/dist')
def handle(route):
    p = ROOT / route.request.url.split('g.local/', 1)[1].split('?')[0]
    try:
        if p.is_file(): route.fulfill(status=200, body=p.read_bytes(), content_type=mimetypes.guess_type(str(p))[0] or 'application/octet-stream')
        else: route.fulfill(status=404, body=b'')
    except Exception: pass
mapid = sys.argv[1] if len(sys.argv) > 1 else 'haven'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1600, 'height': 900}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'low', volume:0, muted:true, cls:'mage', viewSouthTold:true, sizesTold:true, openingSeen:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore', no_wait_after=True); pg.wait_for_timeout(9000)
    pg.evaluate("() => { const b = document.getElementById('boot'); if (b) b.style.display = 'none'; }")
    if mapid != 'haven':
        pg.evaluate(f"() => game.world.loadMap('{mapid}', null)"); pg.wait_for_timeout(5000)
        pg.evaluate("() => { for (const e of game.world.enemies) e.dead = true; game.world.enemies.length = 0; }")
    pg.evaluate("""() => { const w = game.world; window.__log = []; const oc = w.command.bind(w); w.command = (c) => { window.__log.push(c.type); return oc(c); }; const a = game.input.actions; for (const k of ['walkToInteract','patPet','heroCard','shoulderTip','cancelInteract']) if (a[k]) { const f = a[k]; a[k] = (...x) => { window.__log.push(k + (k === 'walkToInteract' && x[0] ? ':' + (x[0].kind || '') + ':' + (x[0].id || x[0].name || '') : '')); return f(...x); }; } }""")
    res = []
    for i in range(30):
        hs = pg.evaluate("() => { const p = game.world.player; const s = game.input.renderer ? game.input.renderer.project(p.x, 1, p.z) : null; return s ? [s.x, s.y] : null; }")
        if not hs: print('no renderer handle'); break
        dy = -140 if i % 2 == 0 else 140
        pg.evaluate("() => { window.__log.length = 0; }")
        pg.mouse.move(hs[0] + (i % 3 - 1) * 30, hs[1] + dy)
        pg.wait_for_timeout(60)
        under = pg.evaluate(f"() => {{ const el = document.elementFromPoint({hs[0] + (i % 3 - 1) * 30}, {hs[1] + dy}); return el ? (el.tagName + '#' + el.id + '.' + String(el.className).slice(0,60) + ' < ' + (el.parentElement ? el.parentElement.id + '.' + String(el.parentElement.className).slice(0,40) : '')) : null; }}")
        pg.mouse.down(button='right'); pg.wait_for_timeout(40); pg.mouse.up(button='right')
        pg.wait_for_timeout(260)
        r = pg.evaluate("() => { const p = game.world.player; const i = game.input; return { mr: i.mouse.right, held: i.held, steer: Math.round(performance.now() - (i.lastMoveSent||0)), log: window.__log.slice(0, 4), mt: p.moveTarget ? [Math.round(p.moveTarget.x*10)/10, Math.round(p.moveTarget.z*10)/10] : null, pz: Math.round(p.z*10)/10 }; }")
        res.append(('up' if dy < 0 else 'dn', under, r['log']))
    bad = [x for x in res if 'move' not in x[2]]
    for x in res: print(x)
    print('clicks without a move:', len(bad), 'of', len(res))
    print('errors', errs[:3])
    b.close()
