# (2.5.1) The Guide (H): opens, Go takes you there, Esc closes. python3 -I test/guidepage.py dist
import pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
import sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1600, 'height': 900}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['anvil','kin','fishing']}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 118; p.spec = 'sharpshooter'; w.recalcStats(); }")
    pg.wait_for_timeout(1500)
    pg.screenshot(path='/tmp/guide-track.png', clip={'x': 1300, 'y': 0, 'width': 300, 'height': 900})
    pg.keyboard.press('h'); pg.wait_for_timeout(800)
    check('H opens the Guide', pg.evaluate("() => game.mode") == 'guide', pg.evaluate("() => game.mode"))
    pg.screenshot(path='/tmp/guide-page.png')
    go = pg.query_selector('#guide-body [data-go]')
    to = go.get_attribute('data-go') if go else None
    if go: go.click()
    pg.wait_for_timeout(4000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    check('Go travels there', pg.evaluate("() => game.world.map.id") == to and pg.evaluate("() => game.mode") == 'play', (to, pg.evaluate("() => game.world.map.id")))
    pg.keyboard.press('h'); pg.wait_for_timeout(400); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check('Esc closes it', pg.evaluate("() => game.mode") == 'play')
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
