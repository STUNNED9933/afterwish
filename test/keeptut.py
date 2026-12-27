# (2.77.4) The Wishkeep's lesson, played as a player plays it: warned at the Waygate, a step into the hidden way, a right-click on Mira, an order had at once, the Hearth, a hero, the first Night called and held.
# "Later" puts it off and it waits; it cannot be thrown away.      python3 -I test/keeptut.py dist
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info != '' else ''), flush=True)
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 760}).new_page(); errs = []; pg.on('pageerror', lambda e: (errs.append(str(e)[:300]), print('ERR', str(e)[:200], (e.stack or '')[:400], flush=True))); pg.route('http://g.local/**', handle)
    pg.add_init_script("window.__noWarm=true;localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, viewSouthTold:true, sizesTold:true, openingSeen:true, autoPotAsked:true, tutSeen:['storage','gear','quests','stats','jobadv','kindled','anvil','kin','fishing','counter','skills','safekey','holdkey','qstring','feat','pings','lunge','pairs','rkey','starlit','brush']}))")
    pg.goto('http://g.local/index.html?lessons'); pg.wait_for_function('() => window.game', timeout=60000); J = pg.evaluate
    J("() => game.realmMake({cls:'mage',spec:'leymage',level:120,gear:'typical',story:'done'},{map:'town'})")
    pg.wait_for_function("() => { const b=document.getElementById('boot'); return game.mode==='play' && (!b || b.classList.contains('gone') || getComputedStyle(b).display==='none') && !game.scene.state().load; }", timeout=150000); pg.wait_for_timeout(800)
    title = lambda: J("() => game.tutor.active ? document.querySelector('#tutor .tu-title').textContent : null")
    OTHER = "() => { if (game.tutor.active && game.tutor.active !== 'keep') game.tutor.skip(); }"  # (the other lessons a hero of 120 has not seen)
    def to(t, secs=40, tick=OTHER):
        for _ in range(int(secs * 2)):
            if title() == t: return True
            if tick: J(tick)
            pg.wait_for_timeout(500)
        return False
    def press(x, z, y, want):  # a right-click on it, where it is drawn by now (this machine draws a frame a second)
        for _ in range(4):
            P = J("([x, y, z]) => { const P = game.renderer.project(x, y, z); return [P.x, P.y]; }", [x, y, z]); pg.mouse.move(*P); pg.wait_for_timeout(700); pg.mouse.down(button='right'); pg.wait_for_timeout(120); pg.mouse.up(button='right')
            if to(want, 9): return True
        return False
    J("() => { game.tutor.cancel(); const p = game.world.player; p.rebirth = p.rebirth || {}; }")
    J("() => { game.panel('travel'); }"); pg.wait_for_timeout(500)
    row = J("() => { const r = document.querySelector('.keep-row[data-map=wishkeep]'); if (r) r.click(); return !!r; }"); pg.wait_for_timeout(500)
    check('the Waygate warns before the first visit', row and J("() => { const m = document.getElementById('confirm-modal'); return !!m && !m.classList.contains('hidden') && /three minutes/.test(m.innerText); }"), row)
    pg.screenshot(path='/tmp/shots/keep_warn.jpg', type='jpeg'); pg.wait_for_timeout(600)
    J("() => [...document.querySelectorAll('#confirm-modal button')].find((b) => /Go now/.test(b.textContent)).click()")
    pg.wait_for_function("() => game.world.map.id === 'wishkeep' && !game.scene.state().load", timeout=120000)
    pg.wait_for_function("() => { const p = game.world.player, P = game.renderer.project(p.x, 1, p.z); return P.visible && P.x > 0 && P.x < innerWidth && P.y > 0 && P.y < innerHeight; }", timeout=150000)
    J("() => { const p = game.world.player; p.x = p.px = -54; p.z = p.pz = 0; }")  # (as one who walks in from Haven's road)
    check('it begins on arriving', to('Your Wishkeep', 40), title())
    check('"Later", and not "Skip"', J("() => document.querySelector('#tutor .tu-skip').textContent") == 'Later'); pg.click('#tutor .tu-skip'); pg.wait_for_timeout(500)
    check('put off, it waits on its card with no way to throw it away', J("() => { const c = document.getElementById('tutor-held'); return game.tutor.active === null && !c.classList.contains('hidden') && /waits for you/.test(c.innerText) && !/Skip/.test(c.innerText); }"), J("() => document.getElementById('tutor-held').innerText"))
    J("() => document.querySelector('#tutor-held [data-th-on]').click()"); pg.wait_for_timeout(400); check('and carries on', title() == 'Your Wishkeep'); pg.click('#tutor .tu-next'); pg.wait_for_timeout(400)
    check('a hidden way', title() == 'A hidden way', [title(), J("() => [game.world.map.id, game.world.player.x, game.world.player.z, game.tutor.step]")]); pg.screenshot(path='/tmp/shots/keep_way.jpg', type='jpeg')
    J("() => game.world.command({ type: 'move', x: game.world.map.ways[0].x, z: game.world.map.ways[0].z })"); check('through it to the middle, and on to Mira', to('Mira, the lampwright', 25), title())
    pg.wait_for_function("() => { const P = game.renderer.project(7.2, 1, 1.4); return P.visible && P.x > 0 && P.x < innerWidth && P.y > 0 && P.y < innerHeight; }", timeout=60000)
    # a right-click on her, on the screen, with the card up
    at = J("() => { const o = game.world.interactables().find((x) => x.id === 'maren'), P = game.renderer.project(o.x, 1.0, o.z), e = document.elementFromPoint(P.x, P.y); return [P.x, P.y, e && (e.id || e.tagName)]; }"); pg.screenshot(path='/tmp/shots/keep_mira.jpg', type='jpeg')
    check('nothing lies over her', at[2] in ('game', 'CANVAS', 'stage') or 'canvas' in str(at[2]).lower(), at)
    check('right-clicked, she talks, and it goes on', press(7.2, 1.4, 1.0, 'Leave an order'), title())
    J("() => document.querySelector('#talk [data-recipe=\"sand\"] button, #talk [data-recipe=\"sand\"]').click()"); pg.wait_for_timeout(300)
    if title() == 'Leave an order': J("() => { const e = document.querySelector('#talk [data-recipe=\"sand\"]'); const b = [...e.querySelectorAll('button')].pop() || e; b.click(); }")
    check('the order given, a Quick Glass is offered', to('Or have it now', 8), title()); pg.screenshot(path='/tmp/shots/keep_quick.jpg', type='jpeg')
    J("() => document.querySelector('#talk .order-quick').click()"); check('done at once', to('Collect it', 8), title()); J("() => document.querySelector('#trade-collect').click()"); check('collected; the Hearth next, her window shut', to('The Hearth', 10) and J("() => game.mode") == 'play', [title(), J("() => game.mode")])
    at = J("() => { const P = game.renderer.project(0, 0.8, 0), e = document.elementFromPoint(P.x, P.y); return [P.x, P.y, e && (e.id || e.tagName)]; }"); check('nothing lies over the Hearth', at[2] in ('game', 'CANVAS', 'stage') or 'canvas' in str(at[2]).lower(), at)
    check('right-clicked, it opens', press(0, 0, 0.8, 'Heroes of its own'), title())
    J("() => document.querySelector('#talk [data-ht=\"heroes\"]').click()"); pg.wait_for_timeout(300); J("() => { const e = document.querySelector('#talk [data-recruit=\"warrior\"]'); (e.matches('button') ? e : e.querySelector('button')).click(); }")
    check('a second hero; now a Night', to('Call a Night', 10), title()); J("() => document.querySelector('#talk [data-ht=\"night\"]').click()"); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/shots/keep_night.jpg', type='jpeg'); J("() => document.querySelector('#btn-call-night').click()")
    check('called: how to call out to them', to('Call out to them', 12), title()); pg.screenshot(path='/tmp/shots/keep_call.jpg', type='jpeg')
    for _ in range(80):
        if J("() => game.world.enemies.some((e) => e.tide && !e.dead && e.state !== 'spawn')"): break
        pg.wait_for_timeout(500)
    J("() => { const e = game.world.enemies.find((x) => x.tide && !x.dead); game.world.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); }"); check('Q named somebody', to('Hold on', 6), title())
    J("() => { const w = game.world; for (let i = 0; i < 60 * 240 && w.tide && w.tide.state === 'on'; i++) w.step(1 / 60); }"); check('the Night over, the lesson ends with it', to('And then go', 15), [title(), J("() => game.world.player.keep.nightMax")])
    check('two heroes held it', J("() => game.world.player.keep.nightMax") >= 1); pg.click('#tutor .tu-next'); pg.wait_for_timeout(400)
    check('and it is remembered', J("() => game.tutor.active") is None and J("() => game.world.player.tut.includes('keep') || JSON.parse(localStorage.getItem('stunned-arena-settings-v1')).tutSeen.includes('keep')"))
    check('no page errors', not errs, errs[:3]); b.close()
print('FAILED ' + str(fails) if fails else 'ALL PASSED'); sys.exit(1 if fails else 0)
