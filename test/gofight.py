# (2.77.2) Go on a kill quest: the walk ends in a fight; two quick right-clicks end it sooner; the story's quest is always in Focus. python3 -I test/gofight.py dist
import pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
import sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1600, 'height': 900}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['storage','gear','quests','stats','jobadv','kindled','skills','anvil','kin','fishing','counter']}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    J = pg.evaluate
    J("() => { const w = game.world, p = w.player; p.level = 12; p.ap && (p.ap.free = 0); w.recalcStats(); for (const q of ['road']) p.quests[q] = { s: 'done', n: 1 }; p.quests.job1_archer = { s: 'done', n: 1 }; p.quests.scarf = { s: 'active', n: 0 }; p.quests.husks = { s: 'active', n: 0 }; p.visited.push('greenwood', 'thistledown', 'fen'); w.questStamp++; }"); pg.wait_for_timeout(1500)
    rows = J("() => document.querySelector('#quest-track').innerText"); pg.wait_for_timeout(200)
    star = pg.query_selector('#quest-track [data-tab="all"]'); star.click(); pg.wait_for_timeout(600)
    J("() => { const r = [...document.querySelectorAll('#quest-track .qt')].find((e) => /Red Scarf/.test(e.innerText)); r.querySelector('.qt-pin').click(); }"); pg.wait_for_timeout(600)
    pg.click('#quest-track [data-tab="focus"]'); pg.wait_for_timeout(700)
    main = J("() => { const Q = game.world.player.quests; return document.querySelector('#quest-track').innerText; }")
    check('Focus: the quest you pinned, and the story quest in hand above it', 'Red Scarf' in main and main.index('Red Scarf') > 0 and 'They Get Back Up' in main and main.index('They Get Back Up') < main.index('Red Scarf'), main[:260])
    # Go, and two right-clicks
    go = "() => { const r = [...document.querySelectorAll('#quest-track .qt')].find((e) => /Red Scarf/.test(e.innerText)); r.querySelector('.qt-go').click(); }"
    J(go); pg.wait_for_timeout(2500)
    walking = "() => { const e = document.getElementById('guide-walk'); return !!e && !e.classList.contains('hidden'); }"
    check('Go starts the walk', J(walking))
    pg.mouse.click(700, 420, button='right'); pg.wait_for_timeout(1200)
    check('one right-click does not end it', J(walking))
    # (two presses 120 ms apart, made in the page: a click from outside waits for a frame, and a frame here can take half a second)
    J("() => new Promise((r) => { const c = document.getElementById('game'), press = () => c.dispatchEvent(new PointerEvent('pointerdown', { button: 2, buttons: 2, clientX: 700, clientY: 420, bubbles: true, pointerId: 1, pointerType: 'mouse' })); press(); const t = performance.now(); while (performance.now() - t < 120) { /* a frame here can take longer than a double click */ } press(); r(); })"); pg.wait_for_timeout(700)
    check('two quick ones do', not J(walking))
    J("() => { const w = game.world; w.loadMap('greenwood', 'town'); }"); pg.wait_for_timeout(2500); pg.wait_for_function("() => !game.scene.state().load && game.mode === 'play'", timeout=90000); pg.wait_for_timeout(1500)
    J(go); hit = False
    for _ in range(80):
        pg.wait_for_timeout(500)
        s2 = J("() => { const w = game.world, p = w.player; return [p.targetId, document.getElementById('guide-walk') && !document.getElementById('guide-walk').classList.contains('hidden'), w.enemies.some((e) => e.hp < e.maxHp || e.dead)]; }")
        if s2[2]: hit = True; break
    check('Go on a kill quest: the walk ends in a fight, with nobody pressing anything', hit and not s2[1], s2)
    # (2.91.0) a place chosen on the map: the walk ends there, and does not go off after the followed quest, back the way it came (Ko Ko, 29 December 2026)
    J("() => { const w = game.world; w.player.autoAttack = false; w.command({ type: 'stop' }); w.loadMap('greenwood', 'town'); }"); pg.wait_for_timeout(2500); pg.wait_for_function("() => !game.scene.state().load && game.mode === 'play'", timeout=90000); pg.wait_for_timeout(1500)
    J("() => { const w = game.world, P = w.map.portals.find((q) => q.to === 'thistledown'), p = w.player; w.enemies.length = 0; p.x = p.px = P.x * 0.86; p.z = p.pz = P.z * 0.86; document.dispatchEvent(new CustomEvent('go-map', { detail: { id: 'thistledown' } })); }"); seen = []
    for _ in range(90):
        pg.wait_for_timeout(500); m = J("() => [game.world.map.id, game.mode, game.scene.state().load]")
        if m[0] == 'thistledown' and m[1] == 'play' and not m[2]: break
    x0 = J("() => [game.world.player.x, game.world.player.z]")
    for _ in range(16): pg.wait_for_timeout(500); seen.append(J("() => game.world.map.id"))
    x1 = J("() => [game.world.player.x, game.world.player.z]"); far = ((x1[0] - x0[0]) ** 2 + (x1[1] - x0[1]) ** 2) ** 0.5
    check('walked to a map: the walk ends there and stays', m[0] == 'thistledown' and set(seen) == {'thistledown'} and not J(walking) and far < 6, [m, sorted(set(seen)), J(walking), round(far, 1)])
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
