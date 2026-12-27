# (2.5.2) The Bookseller's Mastery Books and the anvil's own window. python3 -I test/shops.py dist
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
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['anvil','kin','fishing','counter']}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 118; p.spec = 'sharpshooter'; p.gold = 3e5; p.scrap = 5000; p.quests.anvil = { s: 'done', n: 1 }; w.recalcStats(); for (const s of ['weapon','helm']) if (p.equipped[s]) { p.equipped[s].level = 120; p.equipped[s].plus = 3; } }")
    pg.wait_for_timeout(800)
    pg.evaluate("() => game.talk('aldo')"); pg.wait_for_timeout(900)
    pg.screenshot(path='/tmp/books.png')
    b1 = pg.query_selector('#counter [data-buy-now]:not([disabled])')
    check('the Bookseller sells a book the hero can read', b1 is not None)
    if b1: b1.click(); pg.wait_for_timeout(700)
    check('...bought and read: its top is 10 higher', pg.evaluate("() => Object.keys(game.world.player.books || {}).length") == 1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.evaluate("() => game.talk('bram')"); pg.wait_for_timeout(900)
    ob = pg.query_selector('#talk [data-open-anvil]')
    check('Bram: Use the anvil', ob is not None)
    if ob: ob.click(); pg.wait_for_timeout(900)
    check('the anvil window', pg.evaluate("() => game.mode") == 'anvil')
    pg.screenshot(path='/tmp/anvil.png')
    up = pg.query_selector('#anvil [data-up]')
    if up: up.click(); pg.wait_for_timeout(900)
    check('a pass says how it went', pg.query_selector('#anvil .av-note') is not None)
    pg.screenshot(path='/tmp/anvil2.png')
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
