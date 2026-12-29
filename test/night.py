"""(2.102.0) The night every new hero begins with (src/sim/asked.js): a hero who is not the browser's first. It is fought or passed, the star speaks and asks, what is
answered is kept with the hero, the waking line is the path's own, and Elder Wren hears of it.
Run: python3 -I test/night.py dist [shots] ; ANSWER=live|them|nothing PATH_=bulwark
"""
import os, pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve(); SHOTS = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/shots/night'); SHOTS.mkdir(parents=True, exist_ok=True)
SPEC = os.environ.get('PATH_', 'bulwark'); ANS = os.environ.get('ANSWER', 'them'); ok = fail = 0
def check(c, what, x=''):
    global ok, fail
    if c: ok += 1; print('PASS', what)
    else: fail += 1; print('FAIL', what, x)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.route('http://g.local/**', handle); N = lambda: pg.evaluate('() => game.night()'); shot = lambda n: pg.screenshot(path=str(SHOTS / f'{SPEC}_{n}.png'))
    pg.add_init_script("if (!localStorage.getItem('stunned-arena-settings-v1')) localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true, openingSeen:true, tips:false}))")
    pg.goto('http://g.local/index.html?night' + os.environ.get('Q', '')); pg.wait_for_timeout(3000); pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.click(f'#charmake .cm-thumb[data-spec="{SPEC}"]'); pg.wait_for_timeout(300); pg.click('#charmake .cm-make'); pg.click('.wardrobe [data-apply]'); pg.fill('.wardrobe .cm-name input', 'Tor'); pg.click('.wardrobe .cm-ok'); pg.wait_for_timeout(500)
    if pg.query_selector('.cm-flame .cf-no'): pg.click('.cm-flame .cf-no')
    pg.wait_for_function("() => game.night() && game.night().at === 'fight'", timeout=120000); check(True, 'a second hero begins with the night'); pg.wait_for_timeout(2500); shot('1_fight')
    pg.keyboard.press('Escape'); pg.wait_for_function("() => game.night() && game.night().at === 'voice'", timeout=20000); check(True, 'Esc goes past the fight, to what the star says'); pg.wait_for_timeout(1500); shot('2_voice')
    pg.wait_for_function('() => game.night() && game.night().ask', timeout=60000); check(pg.locator('#opening .op-ask button').count() == 3, 'it asks, with three answers'); pg.wait_for_timeout(900); shot('3_ask')
    pg.click(f'#opening [data-ask="{ANS}"]'); pg.wait_for_timeout(1500); shot('4_answer'); check(N()['asked'] == ANS, 'the answer is heard', str(N()))
    seen = set()
    for _ in range(240):
        n = N()
        if not n: break
        if n['line'] not in seen: seen.add(n['line']); pg.wait_for_timeout(1300); shot(f'5_{len(seen)}')
        pg.wait_for_timeout(250)
    check(any(s.startswith(('You wake', 'You get up')) for s in seen), "the path's own waking line", str(seen))
    pg.wait_for_function("() => !game.night() && game.scene.state().sceneOn", timeout=120000); check(True, 'in Haven, Elder Wren calls'); said = []
    for i in range(80):
        s = pg.evaluate("() => { const e = [...document.querySelectorAll('#scene, .scene-box, #cut, .cut')].find((x) => x.offsetParent); return { on: game.scene.state().sceneOn, t: e ? e.innerText : '' }; }")
        if not s['on']: break
        if s['t'] not in said: said.append(s['t']); shot(f'6_wren{len(said):02d}') if len(said) < 14 else None
        pg.keyboard.press('Space'); pg.wait_for_timeout(450)
    pg.wait_for_timeout(1500); shot('7_after')
    check(pg.evaluate('() => game.world.player.asked') == ANS, 'what was said is kept with the hero', str(pg.evaluate('() => game.world.player.asked')))
    check(pg.evaluate("() => game.mode") == 'talk', 'and then her first quest', pg.evaluate("() => game.mode")); pg.keyboard.press('Escape'); pg.wait_for_timeout(3000)
    check(pg.evaluate(f"() => {{ const s = JSON.parse(localStorage.getItem('stunned-arena-save-v1-{SPEC}') || 'null'); return s && s.asked; }}") == ANS, 'and in the save')
    check(not errs, 'no page errors', str(errs[:3])); print('\n---\n'.join(said)[:2500]); b.close()
print(f'night: {ok} passed, {fail} failed'); sys.exit(1 if fail else 0)
