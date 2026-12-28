"""(2.4) Guided tutorials (ui/tutor.js, ui/tutorials.js). Ko Ko, 15 Dec 2026: every system with a quest that walks
players through it, on screen (what to click lit, the rest darkened), a way to skip, and the ones seen remembered so
another character need not see them again. The Anvil's (taken from Bram at level 10) is played through here.
Run: python3 -I test/tutor.py dist [shots-folder]
"""
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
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
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.evaluate("() => { const p = game.world.player; p.level = 10; game.world.recalcStats(); game.talk('bram'); }"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const c = [...document.querySelectorAll('#talk .quest')].find((c) => /The Anvil/.test(c.textContent)); const b = c && [...c.querySelectorAll('button')].find((b) => /Accept/.test(b.textContent)); b.click(); }"); pg.wait_for_timeout(1500)
    vis = pg.evaluate("() => { const t = document.getElementById('tutor'); return !t.classList.contains('hidden') && getComputedStyle(t.querySelector('.tu-hole')).boxShadow.includes('rgba'); }")
    check(pg.evaluate("() => game.tutor.active") == 'anvil' and vis, 'taking The Anvil starts its guide: the screen darkened, one thing lit')
    check(pg.is_visible('#tutor .tu-skip'), 'with a way to skip it')
    pg.click('#talk [data-open-anvil]'); pg.wait_for_timeout(900) # (2.5.2) the anvil's own window
    check(pg.evaluate("() => game.mode") == 'anvil' and pg.evaluate("() => game.tutor.step") == 1, 'Use the anvil opens its own window, and the guide goes on there', pg.evaluate("() => [game.mode, game.tutor.step]"))
    lit = pg.evaluate("() => { const h = document.querySelector('#tutor .tu-hole').getBoundingClientRect(), b = document.querySelector('#anvil [data-up=\"weapon\"]').getBoundingClientRect(); return b.left >= h.left - 1 && b.right <= h.right + 1 && b.top >= h.top - 1 && b.bottom <= h.bottom + 1 && b.top >= 0 && b.bottom <= innerHeight; }")
    check(lit, 'the step lights the weapon\'s Upgrade button, brought into view')
    shot(pg, '1-click-this')
    pg.click('#anvil [data-up="weapon"]'); pg.wait_for_timeout(800)
    st = pg.evaluate("() => [game.tutor.step, game.world.player.equipped.weapon.plus, game.world.questState('anvil')]")
    check(st in ([2, 1, 'ready'], [2, 2, 'ready']), # (2.78.0) a lucky strike gives two
           'clicking it does it: +1, the quest ready, the guide on one step (not two)', st)
    check(f'+{st[1]} / 5' in pg.inner_text('#anvil [data-cap="weapon"]'), 'the piece shows how far it can go', pg.inner_text('#anvil [data-cap="weapon"]'))
    for _ in range(6):  # (its last pages, however many there are)
        if pg.evaluate("() => game.tutor.active") is None: break
        pg.click('#tutor .tu-next'); pg.wait_for_timeout(500)
    check(pg.evaluate("() => game.tutor.active") is None and pg.evaluate("() => JSON.parse(localStorage.getItem('stunned-arena-settings-v1')).tutSeen.includes('anvil')"), 'done: gone, and remembered as seen')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(800)
    check('anvil' in (pg.evaluate("() => game.world.player.tut") or []), '...on the hero too (so the account knows, on any computer)')
    check(pg.evaluate("() => game.teach('anvil')") is False, 'seen, with "skip tutorials I\'ve seen" on: not shown again')
    check(pg.evaluate("() => game.teach('kin', true)") is True, 'any one can still be played on purpose')
    pg.click('#tutor .tu-skip'); pg.wait_for_timeout(300)
    check(pg.evaluate("() => game.tutor.active") is None, 'Skip ends it at once')
    # (2.4.2) the angler's guide: an "in a tutorial" status (no enemy attacks), and the hero walked to the water
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 8; w.recalcStats(); w.loadMap('greenwood', 'town'); }"); pg.wait_for_timeout(2500)
    pg.evaluate("() => game.talk('gw_hobb')"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const c = [...document.querySelectorAll('#talk .quest')].find((c) => /A Line in the Water/.test(c.textContent)); const b = c && [...c.querySelectorAll('button')].find((b) => /Accept/.test(b.textContent)); b && b.click(); }"); pg.wait_for_timeout(1000)
    check(pg.evaluate("() => game.tutor.active") == 'fishing', "taking Hobb's quest starts the fishing guide")
    if pg.evaluate("() => game.mode") == 'talk': pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    d0 = pg.evaluate("() => { const w = game.world, p = w.player; return Math.min(...w.pools().map((q) => Math.hypot(q.x - p.x, q.z - p.z) - q.r)); }")
    g = pg.evaluate("() => [game.world.player.tutorT > 0, getComputedStyle(document.querySelector('#tutor .tu-guard')).display]")
    check(g[0] and g[1] == 'block', 'while it plays: the "in a tutorial" status, on the hero and on the card', g)
    pg.evaluate("() => { const w = game.world, p = w.player; const e = w.enemies.find((x) => !x.def.boss && !x.dead); if (e) { e.x = p.x + 1.5; e.z = p.z; } }"); pg.wait_for_function("() => { const w = game.world, p = w.player; return Math.min(...w.pools().map((q) => Math.hypot(q.x - p.x, q.z - p.z) - q.r)) < 3.5; }", timeout=90000)
    d1 = pg.evaluate("() => { const w = game.world, p = w.player; return Math.min(...w.pools().map((q) => Math.hypot(q.x - p.x, q.z - p.z) - q.r)); }")
    shot(pg, '2-walked-to-the-water')
    check(d1 < min(d0, 3.5), 'the hero is walked to the nearest pool', f'{d0:.1f} -> {d1:.1f} m')
    check(pg.evaluate("() => game.world.player.hp >= game.world.player.stats.maxHp - 1 && !game.world.enemies.some((e) => e.aggro && !e.dead)"), '...and nothing went for them on the way')
    pg.click('#tutor .tu-skip'); pg.wait_for_timeout(500)
    check(pg.evaluate("() => !(game.world.player.tutorT > 0)") and not pg.is_visible('#tutor .tu-guard'), 'skipped: the status ends with it')
    # (2.4.2) brush, in place of the lookouts: walk in, hidden
    pg.evaluate("() => { const w = game.world, p = w.player, o = w.obstacles.find((o) => o.kind === 'brush'); p.x = p.px = o.x + o.r + 2; p.z = p.pz = o.z; game.act({ type: 'move', x: o.x, z: o.z }); }"); pg.wait_for_function('() => game.world.player.hidden', timeout=90000); pg.wait_for_timeout(400)
    check(pg.evaluate("() => game.world.player.hidden") and pg.is_visible('#hidden-chip'), 'into the brush: hidden, and the screen says so')
    shot(pg, '3-hidden-in-the-brush')
    check(not errs, 'no page errors', errs)
    b.close()
print(f'tutor: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
