"""(2.6.3) The first minutes. Ko Ko, 17 and 19 Dec 2026: "for the first 15 mins of the game, i want there to be no areas
for confusion ... special indicators to highlight where they need to go ... part by part tutorial quests for every
mechanic ... a page to revisit all the tutorial mechanics", and "the guide to elder wren can bug out if the player
clicks out". Played through here: the opening (nothing else leading), Wren's scene skipped with Esc (her window still
comes), the first quest's lesson, Focus and the beacon after taking it, the Tutorials page, and Follow on a quest not
taken yet.  Run: python3 -I test/lessons.py dist
"""
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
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
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true}))")
    pg.goto('http://g.local/index.html?opening&lessons'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(4000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.wait_for_timeout(1500)
    check(pg.evaluate("() => game.opening.active"), 'a new hero: the opening plays')
    check(pg.evaluate("() => !game.hud.trailOn && !game.renderer.beacon"), "in the opening only Bram's light leads: no quest line, no beacon", pg.evaluate("() => game.hud.trailOn"))
    pg.evaluate("() => game.opening.skip()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.wait_for_function("() => typeof game !== 'undefined' && game.scene.on", timeout=90000)
    pg.wait_for_timeout(600)
    pg.keyboard.press('Escape')
    pg.wait_for_function("() => typeof game !== 'undefined' && game.mode === 'talk'", timeout=90000)
    check(pg.evaluate("() => game.mode === 'talk' && !game.scene.on"), "Esc in Wren's scene: the scene ends and her window opens (not the pause menu)", pg.evaluate("() => game.mode"))
    pg.wait_for_function("() => typeof game !== 'undefined' && game.tutor.active === 'quests'", timeout=90000)
    lit = pg.wait_for_function("""() => { const h = document.querySelector('#tutor .tu-hole').getBoundingClientRect(), a = [...document.querySelectorAll('#talk-quests button')].find((x) => /accept/i.test(x.textContent)).getBoundingClientRect();
      return a.left >= h.left - 1 && a.right <= h.right + 1 && a.top >= h.top - 1 && a.bottom <= h.bottom + 1; }""", timeout=60000)  # (the hole follows its target on the next frames)
    pg.wait_for_timeout(1500)
    over = pg.evaluate("""() => { const c = document.querySelector('#tutor .tu-card').getBoundingClientRect(); return [...document.querySelectorAll('#talk p')].filter((e) => { const r = e.getBoundingClientRect(); return r.height && Math.min(c.right, r.right) - Math.max(c.left, r.left) > 4 && Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top) > 4; }).map((e) => e.textContent.slice(0, 40)); }""")
    check(not over, "(2.77.0) the lesson's card lies on none of the quest's words", over)
    check(lit, 'the first quest: its Accept button lit')
    pg.click('#talk-quests button.primary'); pg.wait_for_timeout(900)
    check(pg.evaluate("() => game.world.questState('road')") == 'active', 'accepted')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(1500)
    focus = pg.inner_text('#quest-track')
    check('The Road Out' in focus, 'Focus shows the quest just taken (it was empty)', focus[:120].replace('\n', ' | '))
    check(pg.evaluate("() => game.hud.trailOn") == 'road' and pg.evaluate("() => !!game.renderer.beacon"), 'the line leads on, with a beacon where it ends', pg.evaluate("() => [game.hud.trailOn, game.renderer.beacon && game.renderer.beacon.label]"))
    if pg.evaluate("() => !!game.tutor.active"): pg.click('#tutor .tu-skip'); pg.wait_for_timeout(400)
    dock(pg, '#btn-help'); pg.wait_for_timeout(600)
    pg.click('#help-tuts'); pg.wait_for_timeout(900)
    rows = pg.evaluate("() => [...document.querySelectorAll('#tut-pop .tp-row')].map((r) => [r.querySelector('b').textContent, r.classList.contains('seen')])")
    check(len(rows) >= 12, 'the Tutorials page lists every tutorial', len(rows))
    check(['Quests and the guide', True] in [list(r) for r in rows], '...ticked when seen', rows[:2])
    check(pg.evaluate("() => game.tutor.active") == 'tutpage', '...and has a tour of its own')
    pg.click('#tutor .tu-skip'); pg.wait_for_timeout(300)
    pg.click('#tut-pop [data-tut-read="kin"]'); pg.wait_for_timeout(900)
    check(pg.evaluate("() => game.tutor.active") == 'kin', 'Replay plays one again')
    pg.click('#tutor .tu-skip'); pg.wait_for_timeout(300)
    # Follow, on the Guide page, on a quest not taken yet: the line leads to whoever gives it
    pg.evaluate("() => { const w = game.world, p = w.player; p.quests.road = { s: 'done', n: 6 }; p.level = 7; w.recalcStats(); }"); pg.wait_for_timeout(1200)
    pg.keyboard.press('h'); pg.wait_for_timeout(800)
    pg.evaluate("() => { const r = [...document.querySelectorAll('#guide [data-follow-q]')].find((x) => x.dataset.followQ === 'angler'); r.click(); }"); pg.wait_for_timeout(1500)
    check(pg.evaluate("() => game.hud.trailOn") == '+angler', "Follow on a quest not taken: the line goes to its giver (Hobb, on the Greenwood Trail)", pg.evaluate("() => [game.hud.trailOn, game.renderer.beacon && game.renderer.beacon.label]"))
    check(not errs, 'no page errors', errs)
    b.close()
print(f'lessons: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
