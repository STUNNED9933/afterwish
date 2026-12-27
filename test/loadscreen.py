"""(1.106) The loading screen holds until every model and picture is in, on a slow line, in high graphics.

Ko Ko, 14 December 2026: drawn stand-ins of buildings and fields showed after the screen lifted, and the title's
portraits were blank for a few seconds. Every request for a model or picture is slowed by 80 ms here (one at a time: the route handler runs them in turn); the check is
that when the loading screen lifts (the title, then the way into the world) nothing is still on its way.
Run: python3 -I test/loadscreen.py dist
"""
import pathlib, sys, time, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
ok = fail = 0
def check(cond, what, detail=''):
    global ok, fail
    if cond: ok += 1; print('PASS', what, detail)
    else: fail += 1; print('FAIL', what, detail)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    if p.endswith(('.glb', '.webp', '.png', '.jpg')): time.sleep(float(__import__('os').environ.get('DELAY', '0.08')))
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'high', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true}))")
    pg.goto('http://g.local/index.html')
    pg.wait_for_function("() => document.getElementById('boot').classList.contains('fading') || document.getElementById('boot').classList.contains('gone')", timeout=90000)
    pend = pg.evaluate("() => [...document.querySelectorAll('#title img')].filter(i => i.getAttribute('src') && i.loading !== 'lazy' && !i.complete).map(i => i.src.split('/').slice(-2).join('/'))")
    check(not pend, 'the title page: every portrait is in when the loading screen lifts', str(pend[:4]))
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.evaluate("() => game.mode === 'charmake' && game.quickMake()"); pg.wait_for_timeout(500)  # (15 Dec) a first character, made
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    try: pg.click('#opening .op-skip', no_wait_after=True, timeout=90000)
    except Exception: pass
    # the way into the world: wait for the screen to come up and go again
    t0 = time.time()
    pg.wait_for_function("() => window.game && window.game.world && window.game.world.map", timeout=90000)
    # sample the moment the screen lets go (it may already be going: then right away)
    pg.wait_for_function("() => document.getElementById('boot').classList.contains('fading') || document.getElementById('boot').classList.contains('gone')", timeout=90000)
    s = pg.evaluate("() => ({ started: game.loadStats.started, done: game.loadStats.done, pending: [...game.loadStats.pending].join(','), pics: game.pictures(), map: game.world.map.id })"); s['secs'] = round(time.time() - t0, 1)
    check(s['started'] > 0 and s['started'] == s['done'], 'into the world: every model (people, buildings, props, nature) is in when the screen lifts', str(s))
    check(s['pics'] == 0, 'and every picture on screen', str(s))
    pg.screenshot(path=str(pathlib.Path('/tmp/loadscreen.png')))
    b.close()
print(f'loadscreen: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
