"""(15 Dec 2026) Playing online for the first time, as MapleStory: sign in first, then the characters, then the opening
with the character made, and through Bram's gate straight into Haven with no window in the way. Ko Ko: "players may
feel a little confused after this sudden pop up after naming their wishkin, could you guide them a little."
If joining can't go ahead after the opening (here, a wrong passcode), the window comes up with a line saying why.
Starts its own local server (port 8789, passcode stun, no accounts).
Run: python3 -I test/online-flow.py dist [shots-folder]
"""
import pathlib, sys, urllib.parse, mimetypes, subprocess, time, os, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
REPO = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
ok = fail = 0
def check(cond, what, detail=''):
    global ok, fail
    if cond: ok += 1; print('PASS', what, detail)
    else: fail += 1; print('FAIL', what, detail)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
def shot(pg, name):
    if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True); pg.screenshot(path=str(SHOTS / f'{name}.png'))
env = dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8789', DATA_DIR='/tmp/online-flow-data', PLAYTEST='off', FEEDBACK_FILES='off')
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(REPO), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
URL = 'file://' + str(ROOT / 'index.html') + '?opening&server=ws://127.0.0.1:8789'  # (a file page, as ring-online: the server lets it in)
def page(b, pw_settings):
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', " + json.dumps(json.dumps(pw_settings)) + ")")
    pg.goto(URL); pg.wait_for_timeout(3000)
    return pg, errs
def through_opening(pg):
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(500)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(3000)
    st = pg.evaluate("() => game.scene.state()")
    check(st['op'], 'the opening plays with the character made (no window first)', st)
    note = pg.evaluate("() => { const n = document.querySelector('#opening .op-note'); return n && !n.classList.contains('hidden') ? n.textContent : '' }")
    check("Bram's gate" in note, 'the opening says where the other players are', note)
    pg.wait_for_function("() => !game.scene.state().load", timeout=30000)
    pg.click('#opening .op-skip', no_wait_after=True)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        base = {'graphics': 'low', 'volume': 0, 'muted': True, 'cls': 'warrior', 'viewSouthTold': True, 'sizesTold': True}
        # 1. a brand-new player: Play online, the passcode, the characters, the opening, Haven
        pg, errs = page(b, base)
        pg.click('#btn-signin'); pg.wait_for_timeout(500)
        check(pg.evaluate("() => game.mode") == 'mp', 'Play online opens the online window first', pg.evaluate("() => game.mode"))
        check(not pg.evaluate("() => game.scene.state().op"), 'and not the opening (that comes with a character)')
        lead = pg.inner_text('#mp-lead') if pg.is_visible('#mp-lead') else ''
        check('Sign in first' in lead, 'a line at the top says what this step is for', lead)
        check(pg.text_content('#btn-server').strip() == 'Continue to your characters', 'its button says what comes next', pg.text_content('#btn-server'))
        check(not pg.is_visible('#mp-name'), 'no name asked here (a character has its own, made next)')
        shot(pg, '1-signin-first')
        pg.click('#btn-server'); pg.wait_for_timeout(300)
        check(pg.evaluate("() => game.mode") == 'mp' and 'passcode' in pg.inner_text('#mp-msg').lower(), 'no passcode: it asks for one', pg.inner_text('#mp-msg'))
        pg.fill('#mp-pass', 'stun'); pg.click('#btn-server'); pg.wait_for_timeout(600)
        check(pg.evaluate("() => game.mode") == 'charmake', 'then the characters (none yet: the creation page)', pg.evaluate("() => game.mode"))
        through_opening(pg)
        modes = []
        for _ in range(40):
            m = pg.evaluate("() => [game.mode, !!(game.net && game.net.server)]"); modes.append(m[0])
            if m[1] and m[0] == 'play': break
            pg.wait_for_timeout(250)
        check(pg.evaluate("() => !!(game.net && game.net.server) && game.mode === 'play'"), 'through the gate: straight into Haven on the server', [modes[-1], pg.text_content('#mp-msg'), pg.text_content('#mp-lead')])
        check('mp' not in modes, 'with no online window on the way', sorted(set(modes)))
        check(pg.evaluate("() => game.world.player.charName") == 'Tester', 'as the character made, by its name', pg.evaluate("() => game.world.player.charName"))
        shot(pg, '2-in-haven')
        check(not errs, 'no page errors', errs)
        # 2. joining can't go ahead after the opening (a wrong passcode): the window, saying why
        pg2, errs2 = page(b, dict(base, serverPass='nope'))
        pg2.click('#btn-signin'); pg2.wait_for_timeout(400)
        pg2.click('#btn-server'); pg2.wait_for_timeout(600)
        check(pg2.evaluate("() => game.mode") == 'charmake', 'a passcode saved before: Continue goes on to the characters', pg2.evaluate("() => game.mode"))
        through_opening(pg2)
        pg2.wait_for_function("() => game.mode === 'mp'", timeout=15000)
        lead2 = pg2.inner_text('#mp-lead') if pg2.is_visible('#mp-lead') else ''
        check("Bram's yard was yours alone" in lead2, 'the window says why it is there, after the opening', lead2)
        check(pg2.text_content('#btn-server').strip() == 'Join Haven' and pg2.inner_text('#mp-msg').strip() != '', 'with Join Haven and what went wrong', pg2.inner_text('#mp-msg'))
        shot(pg2, '3-why-the-window')
        pg2.fill('#mp-pass', 'stun'); pg2.click('#btn-server')
        pg2.wait_for_function("() => !!(game.net && game.net.server) && game.mode === 'play'", timeout=15000)
        check(pg2.evaluate("() => game.world.player.charName") == 'Tester', 'the right passcode, and in, as that character')
        check(not errs2, 'no page errors', errs2)
        b.close()
finally:
    srv.terminate()
print(f'online-flow: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
