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
def arrived(pg):
    # (2.77.0) no opening for a character made on an account. Ko Ko: "it can just let players start over a new character, without the opening scene ... The opening is just for trying out"
    # (2.102.0) ...but every new hero begins with the night on the mountain, and Esc twice is past it. Ko Ko, 30 December 2026: "when i deleted my bulwark and created a new one, there was nothing to pique the player's interest"
    pg.wait_for_function("() => game.night() && game.night().at === 'fight'", timeout=120000); check(True, 'Enter: the night first'); pg.keyboard.press('Escape'); pg.wait_for_function("() => game.night() && game.night().ask", timeout=90000); pg.keyboard.press('2'); pg.wait_for_timeout(600)
    check(pg.evaluate("() => game.night().asked") == 'them', 'the star is answered with a key'); pg.keyboard.press('Escape')
    pg.wait_for_function("() => typeof game !== 'undefined' && game.net && game.net.server && game.mode === 'play'", timeout=120000)
    check(not pg.evaluate("() => game.opening.active"), 'and then the server world, with no more of the opening in the way')
    pg.wait_for_function("() => typeof game !== 'undefined' && game.world.player.wishkin && game.world.player.bag.concat(Object.values(game.world.player.equipped)).some((i) => i && i.gift === 'bram')", timeout=90000)
    check(True, "...and what the opening gives is theirs all the same: the little light, and their teacher's weapon")
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        base = {'graphics': 'lowest', 'volume': 0, 'muted': True, 'cls': os.environ.get('CLS', 'warrior'), 'viewSouthTold': True, 'sizesTold': True}
        # 1. a brand-new player
        pg, errs = page(b, base)
        check(pg.evaluate("() => game.mode") == 'title' and pg.is_visible('#login-box') and pg.is_visible('#btn-login'), 'the page opens on the login')
        check(not pg.is_visible('#class-picker') and not pg.is_visible('#class-art'), 'no class page any more')
        check(pg.is_visible('#btn-explore'), 'offline play, on a copy of the game that is not the live site')
        shot(pg, '1-login')
        pg.click('#btn-login'); pg.wait_for_timeout(300)
        check(pg.evaluate("() => game.mode") == 'title' and 'passcode' in pg.text_content('#login-msg').lower(), 'no passcode: it asks for one', pg.text_content('#login-msg'))
        login_to_channels(pg, 'stun')
        shot(pg, '2-channels')
        pg.click('#channel-list .cn-ch[data-ch="2"]'); pg.wait_for_timeout(200)
        check(pg.evaluate("() => game.chPick") == 2, 'a channel picked')
        pg.click('#btn-channel-go'); pg.wait_for_timeout(1200)
        arrived(pg)
        modes = []
        for _ in range(40):
            m = pg.evaluate("() => [game.mode, !!(game.net && game.net.server)]"); modes.append(m[0])
            if m[1] and m[0] == 'play': break
            pg.wait_for_timeout(250)
        check(pg.evaluate("() => !!(game.net && game.net.server) && game.mode === 'play'"), 'through the gate: straight into Haven on the server', [modes[-1], pg.text_content('#mp-msg')])
        check('mp' not in modes, 'with no online window on the way', sorted(set(modes)))
        check(pg.evaluate("() => game.net && game.net.channel") == 2, 'in the channel chosen', pg.evaluate("() => game.net && game.net.channel"))
        check(pg.evaluate("() => game.world.player.charName") == 'Tester', 'as the character made, by its name')
        shot(pg, '3-in-haven')
        for _ in range(8):  # (Wren's scene may be on: Esc ends it, then her window, then opens the menu)
            if pg.evaluate("() => game.mode") == 'pause': break
            pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
        check(pg.evaluate("() => game.mode") == 'pause' and pg.is_visible('#btn-channel') and '2' in pg.text_content('#btn-channel'), 'the menu has Change channel, saying which one you are in', pg.text_content('#btn-channel'))
        pg.click('#btn-channel'); pg.wait_for_timeout(800)
        check(pg.evaluate("() => game.mode") == 'channels' and pg.is_disabled('#channel-list .cn-ch[data-ch="2"]'), 'it lists the channels, yours marked')
        pg.click('#channel-list .cn-ch[data-ch="3"]'); pg.click('#btn-channel-go')
        pg.wait_for_function("() => typeof game !== 'undefined' && game.net && game.net.channel === 3", timeout=90000)
        check(pg.evaluate("() => game.mode") == 'play' and pg.evaluate("() => game.world.map && game.world.map.id") == 'town', 'Change channel: the same place, in channel 3', pg.evaluate("() => game.world.map && game.world.map.id"))
        check(not errs, 'no page errors', errs)
        # 2. joining can't go ahead after the opening (a wrong passcode saved): the window, saying why
        pg2, errs2 = page(b, dict(base, serverPass='nope'))
        login_to_channels(pg2, '')
        pg2.click('#btn-channel-go'); pg2.wait_for_timeout(1200)
        pg2.wait_for_function("() => game.night() && game.night().at === 'fight'", timeout=120000); pg2.keyboard.press('Escape'); pg2.wait_for_timeout(600); pg2.keyboard.press('Escape')  # (2.102.0) the night, passed
        pg2.wait_for_function("() => typeof game !== 'undefined' && game.mode === 'mp'", timeout=90000)
        lead2 = pg2.inner_text('#mp-lead') if pg2.is_visible('#mp-lead') else ''
        check('Your character is ready' in lead2, 'the window says why it is there', lead2)
        check(pg2.text_content('#btn-server').strip() == 'Join Haven' and pg2.inner_text('#mp-msg').strip() != '', 'with Join Haven and what went wrong', pg2.inner_text('#mp-msg'))
        pg2.fill('#mp-pass', 'stun'); pg2.click('#btn-server')
        pg2.wait_for_function("() => typeof game !== 'undefined' && !!(game.net && game.net.server) && game.mode === 'play'", timeout=90000)
        check(pg2.evaluate("() => game.world.player.charName") == 'Tester' and (pg2.evaluate("() => game.net.channel") or 0) >= 1, 'the right passcode, and in, as that character, in the channel chosen', pg2.evaluate("() => game.net.channel"))
        check(not errs2, 'no page errors', errs2)
        b.close()
finally:
    srv.terminate()
print(f'online-flow: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
