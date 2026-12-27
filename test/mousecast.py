# (2.77.2) Skills cast with the mouse alone: a click on the bar aims, a left click fires, a right click puts it down. python3 -I test/mousecast.py dist
import pathlib, urllib.parse, mimetypes, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info != '' else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'low', volume:0, muted:true, cls:'mage', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSkip:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    J = pg.evaluate
    J("""() => { const w = game.world, p = w.player; p.level = 60; p.job1 = true; for (const k of ['q', 'w', 'e', 'r']) p.ranks[k] = 1; w.recalcStats(); p.mana = p.stats.maxMana; game.tutor.cancel(); window.__c = []; const c = w.command.bind(w); w.command = (m) => { if (m.type === 'cast' || m.type === 'castUp' || m.type === 'move' || m.type === 'potion' || m.type === 'parry') window.__c.push(m); return c(m); }; }""")
    pg.wait_for_timeout(600)
    for _ in range(4):
        if J("() => game.mode") == 'play' and not J("() => { const e = document.getElementById('job-card-pop'); return !!e && e.classList.contains('on'); }"): break
        pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
    kinds = J("() => Object.fromEntries(['q','w','e','r'].map((k) => [k, game.world.kit[k] && (game.world.kit[k].name + ' / ' + game.world.kit[k].type)]))"); print(kinds)
    casts = lambda: J("() => window.__c.splice(0).map((m) => [m.type, m.slot, Math.round((m.x || 0) * 10) / 10, m.free])")
    slot = lambda s: pg.query_selector(f'#abilities .slot[data-slot="{s}"]').bounding_box()
    def click(x, y, **k): pg.mouse.move(x, y); pg.mouse.down(**k); pg.mouse.up(**k); pg.wait_for_timeout(500)
    picked = "() => { const e = document.querySelector('#abilities .slot.picked'); return e ? e.dataset.slot : null; }"
    s = slot('q'); cx, cy = s['x'] + s['width'] / 2, s['y'] + s['height'] / 2 + 8
    casts(); click(cx, cy)
    check('a click on Q picks it up and casts nothing yet', J(picked) == 'q' and not [c for c in casts() if c[0] == 'cast'], J(picked))
    pg.mouse.move(820, 300); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/shots/mousecast.png')
    check('its indicator follows the mouse', J("() => !!(game.renderer.skillAim || game.renderer.aim)"))
    pg.mouse.move(820, 300); click(820, 300); c = casts()
    check('a left click casts it there, aimed by hand', len([k for k in c if k[0] == 'cast' and k[1] == 'q' and k[3]]) == 1 and J(picked) is None, c)
    J("() => { game.world.player.cd.q = 0; }"); pg.wait_for_timeout(600)
    click(cx, cy); click(820, 300, button='right'); c = casts()
    check('a right click puts it down, and is not a step', J(picked) is None and not [k for k in c if k[0] in ('cast', 'move')], c)
    click(cx, cy); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); check('Esc puts it down and opens no menu', J(picked) is None and J("() => game.mode") == 'play')
    click(cx, cy); click(cx, cy); c = casts(); check('clicked twice on the bar: put down', J(picked) is None and not [k for k in c if k[0] == 'cast'], c)
    click(cx, cy); first = casts(); w = slot('e'); click(w['x'] + 20, w['y'] + 30); c = casts(); check('another skill takes its place', not [k for k in c if k[1] == 'q'] and (J(picked) == 'e' or any(k[1] == 'e' for k in c)), [J(picked), c, first])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    if J("() => game.mode") != 'play': pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    J("() => { game.world.player.cd.q = 0; }"); pg.wait_for_timeout(400); casts()
    pg.mouse.move(820, 300); pg.keyboard.down('q'); pg.wait_for_timeout(200); pg.keyboard.up('q'); pg.wait_for_timeout(300)
    c = casts(); check('and the key casts as it always did', len([k for k in c if k[0] == 'cast' and k[1] == 'q']) == 1, c)
    s = slot('potion'); click(s['x'] + 20, s['y'] + 25); check('a potion is drunk with a click', any(k[0] == 'potion' for k in casts()))
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED ' + str(fails) if fails else 'ALL PASSED')
