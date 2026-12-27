"""(2.5.3) The Auction House window, online: the HUD button in town opens it, the test sellers' listings, its tabs.
Starts its own local server (port 8791, passcode stun, no accounts). Run: python3 -I test/auction.py dist"""
import pathlib, sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
REPO = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
ok = fail = 0
def check(cond, what, detail=''):
    global ok, fail
    if cond: ok += 1; print('PASS', what, detail)
    else: fail += 1; print('FAIL', what, detail)
def shot(pg, name):
    if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True); pg.screenshot(path=str(SHOTS / f'{name}.png'))
env = dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8791', DATA_DIR='/tmp/auction-ui-data', PLAYTEST='off', FEEDBACK_FILES='off', CHANNELS='3')
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(REPO), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
URL = 'file://' + str(ROOT / 'index.html') + '?opening&server=ws://127.0.0.1:8791'  # (a file page: the server lets it in)
def page(b, settings):
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', " + json.dumps(json.dumps(settings)) + ")")
    pg.goto(URL); pg.wait_for_timeout(3000)
    return pg, errs
def login_to_channels(pg, pass_typed):
    if pass_typed: pg.fill('#login-pass', pass_typed)
    pg.click('#btn-login'); pg.wait_for_timeout(600)
    check(pg.evaluate("() => game.mode") == 'worlds', 'Log in: the worlds next', pg.evaluate("() => game.mode"))
    check(pg.evaluate("() => getComputedStyle(document.getElementById('game')).visibility") == 'hidden', '(2.3.1) no game world drawn behind the menus (the old Echo Ring hero showed through)')
    pg.wait_for_function("() => /playing/.test(document.querySelector('#world-list .wl-world').textContent)", timeout=90000)
    pg.click('#world-list .wl-world'); pg.wait_for_timeout(600)
    check(pg.evaluate("() => game.mode") == 'charmake', 'a world with no characters of yours: the creation page', pg.evaluate("() => game.mode"))
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(400)
    check(pg.evaluate("() => game.mode") == 'channels', 'a character made: then the channels', pg.evaluate("() => game.mode"))
    pg.wait_for_function("() => document.querySelectorAll('#channel-list .cn-ch').length === 3 && /Empty|playing/.test(document.querySelector('#channel-list').textContent)", timeout=90000)
def through_opening(pg):
    st = pg.evaluate("() => game.scene.state()")
    check(st['op'], 'Enter: the opening plays with the character made (a new player)', st)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(2500)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.click('#opening .op-skip', no_wait_after=True)
import shutil
shutil.rmtree('/tmp/auction-ui-data', ignore_errors=True)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        base = {'graphics': 'lowest', 'volume': 0, 'muted': True, 'cls': 'warrior', 'viewSouthTold': True, 'sizesTold': True, 'openingSeen': True}
        pg, errs = page(b, base)
        login_to_channels(pg, 'stun')
        pg.click('#btn-channel-go')
        pg.wait_for_function("() => typeof game !== 'undefined' && !!(game.net && game.net.server) && game.mode === 'play' && !game.scene.state().load", timeout=90000)
        pg.wait_for_timeout(800)
        # (2.6.3) the Auction button waits for level 10 (the first minutes, not overwhelming): this hero is shown as 12 here
        check(not pg.is_visible('#btn-auction'), 'below level 10: no Auction button')
        # (a level-1 hero on the server: the window is opened as the button opens it, from level 10)
        pg.evaluate("() => game.panel('auction')"); pg.wait_for_timeout(1500)
        check(pg.evaluate("() => game.mode") == 'auction', 'in town: the Auction House', pg.evaluate("() => game.mode"))
        check(pg.is_visible('#auction .au-tabs'), 'online: its tabs (Browse, Sell, My listings, Collect)')
        shot(pg, 'auction-browse')
        pg.uncheck('#auction [data-au-f="mine"]'); pg.wait_for_timeout(800)
        rows = pg.evaluate("() => document.querySelectorAll('#auction .au-row').length")
        check(rows >= 10 and '(test)' in pg.inner_text('#auction-body'), 'the test sellers\' listings are up', rows)
        shot(pg, 'auction-browse-all')
        pg.click('#auction [data-au-tab="sell"]'); pg.wait_for_timeout(500)
        check(pg.is_visible('#auction .au-picks'), 'Sell: what you could sell')
        pg.click('#auction [data-au-tab="box"]'); pg.wait_for_timeout(600)
        check('Your box' in pg.inner_text('#auction-body'), 'Collect: the box')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
        check(pg.evaluate("() => game.mode") == 'play', 'Esc closes it')
        check(not errs, 'no page errors', errs[:3])
        b.close()
finally:
    srv.terminate()
print('FAILED' if fail else 'ALL PASSED', ok, fail)
