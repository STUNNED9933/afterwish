"""(2.4) Guided tutorials (ui/tutor.js, ui/tutorials.js). Ko Ko, 15 Dec 2026: every system with a quest that walks
players through it, on screen (what to click lit, the rest darkened), a way to skip, and the ones seen remembered so
another character need not see them again. The Anvil's (taken from Bram at level 10) is played through here.
Run: python3 -I test/tutor.py dist [shots-folder]
"""
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
SHOTS = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
ok = fail = 0
def check(cond, what, detail=''):
    global ok, fail
    if cond: ok += 1; print('PASS', what, detail)
    else: fail += 1; print('FAIL', what, detail)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
def shot(pg, name):
    if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True); pg.screenshot(path=str(SHOTS / f'{name}.png'))
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true, openingSeen:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => !game.scene.state().load", timeout=30000)
    pg.evaluate("() => { const p = game.world.player; p.level = 10; game.world.recalcStats(); game.talk('bram'); }"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const c = [...document.querySelectorAll('#talk .quest')].find((c) => /The Anvil/.test(c.textContent)); const b = c && [...c.querySelectorAll('button')].find((b) => /Accept/.test(b.textContent)); b.click(); }"); pg.wait_for_timeout(1500)
    vis = pg.evaluate("() => { const t = document.getElementById('tutor'); return !t.classList.contains('hidden') && getComputedStyle(t.querySelector('.tu-hole')).boxShadow.includes('rgba'); }")
    check(pg.evaluate("() => game.tutor.active") == 'anvil' and vis, 'taking The Anvil starts its guide: the screen darkened, one thing lit')
    check(pg.is_visible('#tutor .tu-skip'), 'with a way to skip it')
    pg.click('#tutor .tu-next'); pg.wait_for_timeout(700)
    lit = pg.evaluate("() => { const h = document.querySelector('#tutor .tu-hole').getBoundingClientRect(), b = document.querySelector('#talk [data-up=\"weapon\"]').getBoundingClientRect(); return b.left >= h.left - 1 && b.right <= h.right + 1 && b.top >= h.top - 1 && b.bottom <= h.bottom + 1 && b.top >= 0 && b.bottom <= innerHeight; }")
    check(lit, 'the step lights the weapon\'s Upgrade button, brought into view')
    shot(pg, '1-click-this')
    pg.click('#talk [data-up="weapon"]'); pg.wait_for_timeout(800)
    st = pg.evaluate("() => [game.tutor.step, game.world.player.equipped.weapon.plus, game.world.questState('anvil')]")
    check(st == [2, 1, 'ready'], 'clicking it does it: +1, the quest ready, the guide on one step (not two)', st)
    check('+1 / 5' in pg.inner_text('#talk [data-cap="weapon"]'), 'the piece shows how far it can go', pg.inner_text('#talk [data-cap="weapon"]'))
    pg.click('#tutor .tu-next'); pg.wait_for_timeout(400); pg.click('#tutor .tu-next'); pg.wait_for_timeout(400)
    check(pg.evaluate("() => game.tutor.active") is None and pg.evaluate("() => JSON.parse(localStorage.getItem('stunned-arena-settings-v1')).tutSeen.includes('anvil')"), 'done: gone, and remembered as seen')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(800)
    check('anvil' in (pg.evaluate("() => game.world.player.tut") or []), '...on the hero too (so the account knows, on any computer)')
    check(pg.evaluate("() => game.teach('anvil')") is False, 'seen, with "skip tutorials I\'ve seen" on: not shown again')
    check(pg.evaluate("() => game.teach('kin', true)") is True, 'any one can still be played on purpose')
    pg.click('#tutor .tu-skip'); pg.wait_for_timeout(300)
    check(pg.evaluate("() => game.tutor.active") is None, 'Skip ends it at once')
    check(not errs, 'no page errors', errs)
    b.close()
print(f'tutor: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
