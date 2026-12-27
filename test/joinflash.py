"""(2.3) The way in, as MapleStory's: a login page, then a world, then a character (made, for a new player), then a
channel, then (a new player) the opening, and through Bram's gate straight into Haven in that channel. In the game,
Change Channel moves the hero to the same map in another. Ko Ko, 15 Dec 2026: "a login page, first, then select a
server, then select their character. Finally ... choose a channel to join and they will get into the game".
If joining can't go ahead after the opening (a wrong passcode), the window comes up with a line saying why.
Starts its own local server (port 8789, passcode stun, no accounts, 3 channels).
Run: python3 -I test/online-flow.py dist [shots-folder]
"""
import pathlib, sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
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
env = dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8789', DATA_DIR='/tmp/online-flow-data', PLAYTEST='off', FEEDBACK_FILES='off', CHANNELS='3')
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(REPO), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
URL = 'file://' + str(ROOT / 'index.html') + '?opening&server=ws://127.0.0.1:8789'  # (a file page: the server lets it in)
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
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        base = {'graphics': 'lowest', 'volume': 0, 'muted': True, 'cls': 'warrior', 'viewSouthTold': True, 'sizesTold': True, 'openingSeen': True}
        pg, errs = page(b, base)
        login_to_channels(pg, 'stun')
        # watch every frame from the channel's Enter: is the world ever shown before the loading screen?
        pg.evaluate("""() => { window.__f = []; const tick = () => { const st = game.scene.state(); const vis = getComputedStyle(document.getElementById('game')).visibility !== 'hidden' && !document.body.classList.contains('menu-on');
            window.__f.push([game.mode, !!st.load, vis, !!(game.net && game.net.server)]); if (window.__f.length < 900) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }""")
        pg.click('#btn-channel-go')
        pg.wait_for_function("() => typeof game !== 'undefined' && !!(game.net && game.net.server) && game.mode === 'play' && !game.scene.state().load", timeout=90000)
        pg.wait_for_timeout(500)
        f = pg.evaluate("() => window.__f")
        first_load = next((i for i, x in enumerate(f) if x[1]), None)
        leaked = [i for i, x in enumerate(f) if x[0] == 'play' and x[2] and not x[1] and (first_load is None or i < first_load)]
        check(first_load is not None, 'joining raises the loading screen', len(f))
        check(not leaked, '(16 Dec) no frame of the world before it', leaked[:5])
        check(not errs, 'no page errors', errs[:3])
finally:
    srv.terminate()
print(f"joinflash: {ok} passed, {fail} failed")
sys.exit(1 if fail else 0)
