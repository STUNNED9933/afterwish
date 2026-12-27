# (2.77.2) The storage keepers. python3 -I test/keepers.py dist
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
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['storage','gear','anvil','kin','fishing','counter']}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 60; w.recalcStats(); while (p.bag.length < 5) w.giveItem({ ...p.equipped.weapon, id: 'k' + p.bag.length, name: 'Spare ' + p.bag.length, cls: null, slot: 'ring' }); }")
    for town, at in (('town', '-7.2,-1.6'), ('saltgate', '7.4,2.6')):
        if town != 'town': pg.evaluate("(t) => { const w = game.world; w.player.visited.push(t); w.loadMap(t, null); }", town); pg.wait_for_timeout(1500); pg.wait_for_function("() => !game.scene.state().load && game.mode === 'play'", timeout=90000)
        pg.evaluate("(a) => { const [x, z] = a.split(',').map(Number), p = game.world.player; p.x = p.px = x; p.z = p.pz = z; }", at); pg.wait_for_timeout(2500)
        pg.screenshot(path=f'/tmp/shots/keeper-{town}.png')
        pg.evaluate("(t) => game.talk('sk_' + t)", town); pg.wait_for_timeout(1200)
        check(f'{town}: talking to the storage keeper opens the storage', pg.evaluate("() => game.mode === 'gear' && !document.querySelector('#inv-forge-body').classList.contains('hidden') && !!document.querySelector('.fg-keeper p').textContent"))
        pg.screenshot(path=f'/tmp/shots/keeper-{town}-open.png')
        n = pg.evaluate("() => game.world.player.bag.length")
        pg.click('#forge [aria-label="In your bag"] .cell'); pg.wait_for_timeout(500)
        check(f'{town}: a click puts a piece in', pg.evaluate("() => game.world.player.bag.length") == n - 1)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
        check(f'{town}: Esc goes back to the game', pg.evaluate("() => game.mode") == 'play')
        pg.keyboard.press('i'); pg.wait_for_timeout(700)
        check(f'{town}: opened with I, nobody is speaking', pg.evaluate("() => !document.querySelector('.fg-keeper')"))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
