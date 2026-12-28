# (2.75.0) The lesson in animation cancelling, from the server world and back (openLesson, leaveLesson in main.js). Starts its own local server.  python3 test/lesson-online.py /tmp/out
import sys, pathlib, subprocess, time, os, signal
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/lesson-online'); OUT.mkdir(parents=True, exist_ok=True)
# served over http (0.60): a file:// page's storage can come back empty after the game reloads itself
url = 'http://localhost:8773/index.html?server=ws://127.0.0.1:8788'
web = subprocess.Popen(['python3', '-m', 'http.server', '8773', '--directory', str(ROOT / 'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
env = dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8788')
def start():
    return subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(ROOT), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
srv = start(); time.sleep(1.5)
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    errs = []
    ctx = b.new_context(viewport={'width': 1100, 'height': 700})
    pg = ctx.new_page()
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer'}))")
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(2500)
    pg.evaluate("() => game.openMp()"); pg.fill('#mp-name', 'Ann'); pg.fill('#mp-pass', 'stun'); pg.click('#btn-server')
    pg.wait_for_function("() => typeof game !== 'undefined' && game.net && game.net.server && game.mode === 'play'", timeout=90000)
    pg.wait_for_timeout(9000)
    me = "() => { const p = game.world.player; return [game.world.cls, p.level, p.gold, (p.bag || []).length, Object.keys(p.equipped || {}).filter((k) => p.equipped[k]).length].join() }"
    was = pg.evaluate(me)
    pg.evaluate("() => game.tutor.tryIt('cancel')")
    pg.wait_for_selector('#lesson-ask [data-go]', timeout=90000)
    check('it asks first', 'come straight back' in pg.inner_text('#lesson-ask'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check('Esc: still in Haven, nothing changed', pg.locator('#lesson-ask').count() == 0 and pg.evaluate("() => !!(game.net && game.net.server)"))
    pg.evaluate("() => game.tutor.tryIt('cancel')"); pg.click('#lesson-ask [data-go]')
    pg.wait_for_function("() => typeof game !== 'undefined' && game.world.practice && game.mode === 'play' && !game.net", timeout=90000)
    pg.wait_for_selector('#cancel-lesson:not(.hidden) .cl-line', timeout=90000)
    check('in the quiet place, with straw men', pg.evaluate("() => game.world.enemies.length") == 3, pg.evaluate("() => game.world.enemies.length"))
    pg.wait_for_function("() => document.getElementById('boot').classList.contains('gone')", timeout=90000)
    check('nothing else on the screen', pg.evaluate("() => getComputedStyle(document.getElementById('hud')).opacity") == '0'); pg.wait_for_timeout(400); pg.screenshot(path=str(OUT / 'lesson.png'))
    pg.click('.cl-leave')
    pg.wait_for_function("() => typeof game !== 'undefined' && game.net && game.net.server && game.mode === 'play' && !game.world.practice", timeout=90000)
    pg.wait_for_timeout(3000)
    check('back in the server world, the same hero with the same things', pg.evaluate(me) == was, f"{was} then {pg.evaluate(me)}")
    check('the lesson is put away', pg.evaluate("() => document.getElementById('cancel-lesson').classList.contains('hidden') && !document.body.classList.contains('lesson-on')"))
    # (29 Dec 2026) and from the Test Realm. Ko Ko: "when i left the tutorial room for the animation cancelling, I was logged into a different character entirely (mage lv 1) and not my initial character which was a lv 200 bulwark"
    pg2 = b.new_context(viewport={'width': 1100, 'height': 700}).new_page(); pg2.on('pageerror', lambda e: errs.append(str(e)))
    pg2.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'mage', openingSeen:true}))")
    pg2.goto('http://localhost:8773/index.html'); pg2.wait_for_function("() => typeof game !== 'undefined' && game.mode === 'title'", timeout=90000); pg2.wait_for_timeout(1500)
    real = pg2.evaluate("() => JSON.stringify(Object.keys(localStorage).filter((k) => /save/.test(k)).map((k) => [k, localStorage[k]]))")
    pg2.evaluate("() => game.realmMake({ cls: 'warrior', spec: 'bulwark', level: 200, gear: 'typical', story: 'done' }, { map: 'amberwood' })")
    gone = "() => game.mode === 'play' && document.getElementById('boot').classList.contains('gone')"
    pg2.wait_for_function(gone, timeout=120000); pg2.wait_for_timeout(2500)
    who = "() => { const p = game.world.player; return [game.world.cls, p.spec, p.level, Object.keys(p.equipped || {}).filter((k) => p.equipped[k]).length, !!game.world.realm, game.world.map && game.world.map.id].join() }"
    w0 = pg2.evaluate(who); pg2.evaluate("() => game.tutor.tryIt('cancel')")
    pg2.wait_for_function("() => game.world.practice", timeout=90000); pg2.wait_for_function(gone, timeout=90000); pg2.wait_for_timeout(800)
    pg2.click('.cl-leave'); pg2.wait_for_function("() => game.mode === 'play' && !game.world.practice", timeout=90000); pg2.wait_for_timeout(6000)
    check('from the Test Realm: the same test hero, in the same place', pg2.evaluate(who) == w0, f"{w0} then {pg2.evaluate(who)}")
    now = pg2.evaluate("() => JSON.stringify(Object.keys(localStorage).filter((k) => /save/.test(k)).map((k) => [k, localStorage[k]]))")
    check('and the real heroes of this browser are untouched', now == real)
    check('no page errors', not errs, errs[:3])
    b.close()
srv.terminate()
web.terminate()
print('FAILED' if fails else 'ALL PASSED')
sys.exit(1 if fails else 0)
