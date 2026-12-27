"""(14 Dec 2026) Story scenes and Wren's call after the opening.

Ko Ko: "during these dialog scenes, all the nearby mobs should be removed (to remove distractions), and the player should
path to the talking NPC during auto pilot, where they won't be able to move their characters until the dialog is over";
and after the opening "a npc can call out to them leading to an dialog with elder wren".
Run: python3 -I test/scenes.py dist
"""
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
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
def settle(pg):
    # an arrival's loading screen (up to 15 s in a headless browser): the world waits behind it
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000); pg.wait_for_timeout(300)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true}))")
    pg.goto('http://g.local/index.html?opening'); pg.wait_for_timeout(3000)
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.evaluate("() => game.mode === 'charmake' && game.quickMake()"); pg.wait_for_timeout(500)  # (15 Dec) a first character, made
    pg.keyboard.press('Escape'); pg.wait_for_timeout(5000)  # (2.77.0) pressed while it loads: nothing may open behind the screen
    check(pg.evaluate("() => game.mode") == 'play', 'Esc at the loading screen opens nothing behind it', pg.evaluate("() => game.mode"))
    pg.click('#opening .op-skip', no_wait_after=True); pg.wait_for_timeout(6000)
    pg.evaluate("() => { const b = document.getElementById('boot'); b.style.display = 'none'; b.classList.add('gone'); }")
    # the opening ends at the gate now: no step about Wren in it
    steps = pg.evaluate("() => game.opening.active")
    check(not steps, 'the opening is over (skipped here)')
    # Wren's call, in Haven
    pg.evaluate("() => { const w = game.world; w.loadMap('town', 'yard'); const p = w.player; p.quests = {}; p.x = p.px = 6; p.z = p.pz = 6; game.scene.wrenCall(); }")
    settle(pg)
    try: pg.wait_for_function("() => typeof game !== 'undefined' && game.scene.on", timeout=90000)  # (2.14.7) a slow frame made a fixed 3.6 s too short now and then
    except Exception: pass
    check(pg.evaluate("() => game.scene.on"), 'in Haven: someone calls out, and Wren\'s scene begins')
    pg.wait_for_function("() => document.getElementById('moment').classList.contains('on')", timeout=90000)
    near = pg.evaluate("() => { const w = game.world, p = w.player, o = w.map.obstacles.find((x) => x.kind === 'npc' && x.id === 'wren'); return Math.hypot(p.x - o.x, p.z - o.z); }")
    check(near < 3.4, 'the hero walks to Wren on their own', f'{near:.2f} m')
    pos = pg.evaluate("() => [game.world.player.x, game.world.player.z]")
    pg.mouse.click(300, 300, button='right'); pg.wait_for_timeout(800)
    pos2 = pg.evaluate("() => [game.world.player.x, game.world.player.z]")
    check(abs(pos[0] - pos2[0]) + abs(pos[1] - pos2[1]) < 0.05, 'and cannot be moved while the scene plays', f'{pos} {pos2}')
    check(pg.evaluate("() => document.getElementById('moment').classList.contains('on')"), 'a line waits on screen')
    for _ in range(5):
        pg.wait_for_timeout(1300); pg.keyboard.press('Space')
    pg.wait_for_timeout(900)
    check(not pg.evaluate("() => game.scene.on") and pg.evaluate("() => game.mode") == 'talk', 'Space reads it through; then Wren\'s panel opens', pg.evaluate("() => game.mode"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    # a scene out in the field: the foes near are cleared away, and nothing reaches the hero
    pg.evaluate("""() => { const w = game.world; w.loadMap('greenwood', 'town'); const p = w.player;
      /*field*/ for (let i = 0; i < 4; i++) w.spawnEnemy('ashwolf' in (w.defs || {}) ? 'ashwolf' : w.enemies[0] ? w.enemies[0].type : 'husk', { x: p.x + 2 + i, z: p.z + 1, level: 5 }); }""")
    settle(pg)
    near0 = pg.evaluate("() => { const w = game.world, p = w.player; return w.enemies.filter((e) => !e.dead && !e.def.boss && Math.hypot(e.x - p.x, e.z - p.z) < 18).length; }")
    pg.evaluate("() => game.scene.play([['', 'A test of the quiet.'], ['', 'And another line.']])")
    pg.wait_for_timeout(1500)
    near1 = pg.evaluate("() => { const w = game.world, p = w.player; return w.enemies.filter((e) => !e.dead && !e.def.boss && Math.hypot(e.x - p.x, e.z - p.z) < 18).length; }")
    check(near0 > 0 and near1 == 0, 'a scene in the field: every foe near is gone', f'{near0} -> {near1}')
    hp = pg.evaluate("() => game.world.player.hp")
    pg.evaluate("() => game.world.hitPlayer(50, {})")
    check(pg.evaluate("() => game.world.player.hp") == hp, 'and nothing reaches the hero while it plays')
    for _ in range(3):
        pg.wait_for_timeout(1300); pg.keyboard.press('Space')
    pg.wait_for_timeout(600)
    check(not pg.evaluate("() => game.scene.on") and pg.evaluate("() => game.world.player.sceneT") == 0, 'when it ends, the hero is free again')
    check(not errs, 'no page errors', str(errs[:2]))
    b.close()
print(f'scenes: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
