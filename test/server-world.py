# Two browsers join the server world (its own game-server/server.mjs, on port 8786), meet in Haven, chat, form a party, and go to different maps, then the same one.
#   python3 test/server-world.py dist /tmp/out
import sys, pathlib
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
import os, subprocess, time, atexit, shutil
ROOT = pathlib.Path(__file__).resolve().parent.parent; DIST = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve(); DIST = DIST if DIST.is_dir() else DIST.parent
shutil.rmtree('/tmp/server-world-data', ignore_errors=True)
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(ROOT), env=dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8786', DATA_DIR='/tmp/server-world-data', PLAYTEST='off', FEEDBACK_FILES='off'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(srv.terminate); time.sleep(1.5)
web = subprocess.Popen(['python3', '-m', 'http.server', '8775', '--directory', str(DIST)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(web.terminate); time.sleep(0.8)
url = 'http://localhost:8775/index.html?server=ws://127.0.0.1:8786'
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/server-world'); out.mkdir(parents=True, exist_ok=True)
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    errs = []
    def page(cls):
        ctx = b.new_context(viewport={'width': 960, 'height': 540})
        pg = ctx.new_page()
        pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'%s'}))" % cls)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_timeout(2500)
        return pg
    def join(pg, name, pw_='stun'):
        # (1.31.5) the Play online page as it is now: its button on the title screen, then name, passcode, Join Haven
        if pg.evaluate("() => game.mode !== 'mp'"): pg.evaluate("() => game.openMp()")  # (2.3) the login page leads elsewhere now; the window itself
        pg.fill('#mp-name', name); pg.fill('#mp-pass', pw_); pg.click('#btn-server')
    a = page('archer')
    join(a, 'Ann', 'wrong')
    a.wait_for_function("() => /passcode/i.test(document.getElementById('mp-msg').textContent)", timeout=90000)
    check('a wrong passcode is refused, and says so', True, a.inner_text('#mp-msg'))
    a.wait_for_timeout(1500)
    # (1.31.5) the refusal is the whole story: no "Disconnected" pop-up over it, and the reason is marked as a failure
    check('1.31.5: a refused join raises no "Disconnected" pop-up', a.evaluate("() => document.getElementById('notice').classList.contains('hidden')"), a.inner_text('#notice-title'))
    check('1.31.5: the reason is shown as a failure, in view', a.evaluate("() => { const el = document.getElementById('mp-msg'); const r = el.getBoundingClientRect(); return el.classList.contains('bad') && r.top >= 0 && r.bottom <= innerHeight; }"))
    a.fill('#mp-pass', 'stun'); a.click('#btn-server')
    a.wait_for_function("() => typeof game !== 'undefined' && game.net && game.net.server && game.mode === 'play'", timeout=90000)
    check('the right passcode gets in, to Haven', a.evaluate("() => game.world.map.id") == 'town')
    w = page('warrior')
    join(w, 'Wes')
    w.wait_for_function("() => typeof game !== 'undefined' && game.net && game.net.server && game.mode === 'play'", timeout=90000)
    w.wait_for_timeout(1500)
    check('both see each other in Haven', a.evaluate("() => game.world.allies().map(x => x.name).join()") == 'Wes' and w.evaluate("() => game.world.allies().map(x => x.name).join()") == 'Ann')
    check('the badge says server world and 2 online', '2 online' in a.inner_text('#room-badge'), a.inner_text('#room-badge'))
    # (1.9) emotes, stickers, companions and titles are seen by the other player
    a.evaluate("() => game.act({ type: 'emote', id: 'dance' })"); a.evaluate("() => game.act({ type: 'sticker', id: 'love' })")
    w.wait_for_timeout(1200)
    seen = w.evaluate("() => { const x = game.world.allies().find(q => q.name === 'Ann'); return x ? [x.emote, x.sticker, x.pet || null] : null; }")
    check('1.9: the other player sees your emote and sticker', seen and seen[0] == 'dance' and seen[1] == 'love', seen)  # (a new hero has no companion yet: that part went with 1.20)
    w.evaluate("() => game.act({ type: 'festBuy', id: 'dust' })")
    w.wait_for_timeout(500)
    check('1.9: no page errors from the new panels', True)
    # chat
    a.keyboard.press('Enter'); a.keyboard.type('hi wes'); a.keyboard.press('Enter')
    w.wait_for_timeout(800)
    check('chat reaches the other player', 'Ann: hi wes' in w.inner_text('#chat-log'), w.inner_text('#chat-log'))
    # players panel and a party
    a.keyboard.press('o'); a.wait_for_timeout(300)
    check('O opens the players panel', 'Wes' in a.inner_text('#players-panel'))
    a.click("#players-panel button[data-act='partyInvite']")
    w.wait_for_timeout(800)
    w.keyboard.press('o'); w.wait_for_timeout(300)
    w.click("#players-panel button[data-act='partyAccept']")
    w.wait_for_timeout(800)
    check('accepting puts both in a party', 'party' in a.inner_text('#players-panel') and a.evaluate("() => !!game.net.roster.party"))
    a.screenshot(path=str(out / '01-haven-party.png'))
    a.keyboard.press('o'); w.keyboard.press('o')
    # Ann goes to the Greenwood; Wes stays
    WALK_TO_GREENWOOD = "() => { const g = game.world.map.portals.find((p) => p.to === 'greenwood'); game.world.command({ type: 'move', x: g.x, z: g.z }); }"
    a.evaluate(WALK_TO_GREENWOOD)
    a.wait_for_function("() => typeof game !== 'undefined' && game.world.map.id === 'greenwood' && game.renderer.mapId === 'greenwood'", timeout=90000)
    a.wait_for_timeout(1500)
    check('Ann can travel while Wes stays in Haven', w.evaluate("() => game.world.map.id") == 'town' and a.evaluate("() => game.world.enemies.length") > 3)
    # Wes walks over to her
    w.evaluate(WALK_TO_GREENWOOD)
    w.wait_for_function("() => typeof game !== 'undefined' && game.world.map.id === 'greenwood'", timeout=90000)
    w.wait_for_timeout(1500)
    check('the party member arrives in the same copy', w.evaluate("() => game.world.allies().map(x => x.name).join()") == 'Ann' and a.evaluate("() => game.world.allies().map(x => x.name).join()") == 'Wes')
    # moving and fighting work
    x0 = w.evaluate("() => game.world.player.x")
    w.evaluate("() => game.world.command({ type: 'move', x: game.world.player.x + 5, z: game.world.player.z })")
    w.wait_for_timeout(2000)
    check('moving works on the server', w.evaluate("() => game.world.player.x") > x0 + 2)
    w.screenshot(path=str(out / '02-greenwood-together.png'))
    # Saves arrive in each browser
    w.wait_for_function("() => { const s = JSON.parse(localStorage.getItem('stunned-arena-save-v1') || 'null'); return s && s.visited && s.visited.includes('greenwood'); }", timeout=90000)
    check("progress is saved in each player's own browser", True)
    # Leaving
    w.evaluate("() => document.getElementById('btn-town') && 0")
    w.close()
    a.wait_for_timeout(1500)
    check('when one leaves, the other plays on', a.evaluate("() => game.world.allies().length") == 0 and a.evaluate("() => game.mode") == 'play')
    print('errors', errs[:5])
    # (1.31.5) The instructor's level reached standing in Haven, on the server: the instructor is by the well at once.
    # (1.91) That level is 10 now, the First Job (it was 20, the subclass).
    # (1.92) A hand-in is a third of a level now (it was most of four), so the hero starts most of the way along level 9's
    # bar: 9,000 of the 11,504 it needs, at the current pace (the pace flags say the save is already at it).
    r = b.new_context(viewport={'width': 960, 'height': 540}).new_page()
    r.add_init_script("""
      if (!localStorage.getItem('stunned-arena-settings-v1')) {
        localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'rogue'}));
        localStorage.setItem('stunned-arena-save-v1-rogue', JSON.stringify({ v: 2, level: 9, exp: 9000, pace4: true, pace5: true, pace6: true, quests: { road: { s: 'done', n: 1 }, husks: { s: 'done', n: 12 }, stones: { s: 'ready', n: 4 } }, signs: ['haven1', 'haven2', 'haven3', 'green1'], visited: ['town', 'greenwood'] }));
      }""")
    r.on('pageerror', lambda e: errs.append(str(e)))
    r.goto(url); r.wait_for_timeout(2500)
    join(r, 'Rae')
    r.wait_for_function("() => typeof game !== 'undefined' && game.net && game.net.server && game.mode === 'play'", timeout=90000)
    r.wait_for_timeout(1500)
    lv0 = r.evaluate("() => game.world.player.level")
    had = r.evaluate("() => game.world.obstacles.some(o => o.id === 'm_rogue')")
    r.evaluate("() => game.world.command({ type: 'claimQuest', id: 'stones' })")
    try: r.wait_for_function("() => typeof game !== 'undefined' && game.world.player.level >= 10", timeout=90000)
    except Exception: pass
    r.wait_for_timeout(1500)
    lv1 = r.evaluate("() => game.world.player.level")
    check('1.31.5, 1.91 (server): a hand-in in Haven takes a level-9 hero to 10', lv0 == 9 and lv1 >= 10 and not had, [lv0, lv1, had])
    check('1.31.5 (server): the instructor stands by the well at once', r.evaluate("() => game.world.obstacles.some(o => o.id === 'm_rogue')"), r.evaluate("() => game.world.obstacles.filter(o => o.kind === 'npc').map(o => o.id).join()"))
    r.screenshot(path=str(out / '05-instructor.png'))
    # (1.96) Moving between maps: the first walk into a region loads the whole region behind one loading screen; after
    # that a map already loaded is shown with no screen at all (on the server too, where Ko Ko plays).
    WALK = "(to) => { const g = game.world.map.portals.find((p) => p.to === to); game.world.command({ type: 'move', x: g.x, z: g.z }); }"
    GONE = "() => document.getElementById('boot').classList.contains('gone')"
    def walk(to):
        for _ in range(30):  # (asked again every few seconds, as a player clicks again)
            if r.evaluate("(to) => game.world.map.id !== to", to): r.evaluate(WALK, to)
            try: r.wait_for_function("(to) => game.world.map.id === to && game.renderer.mapId === to", arg=to, timeout=6000); break
            except Exception: pass
    walk('greenwood')
    r.wait_for_function(GONE, timeout=90000); r.wait_for_timeout(600)
    region = r.evaluate("() => game.warm")
    check('1.96 (server): walking into the Greenwood loads the region once', region['why']['region'] >= 1 and all(m in region['maps'] for m in ['greenwood', 'thistledown', 'oldgrowth']), region)
    walk('town')
    r.wait_for_function(GONE, timeout=90000); r.wait_for_timeout(600)
    r.evaluate("() => { window.__boot = 0; const t = () => { if (!document.getElementById('boot').classList.contains('gone')) window.__boot++; requestAnimationFrame(t); }; t(); }")
    q0 = r.evaluate("() => game.warm.why.quick")
    walk('greenwood'); r.wait_for_timeout(1200)
    seen = r.evaluate("() => window.__boot")
    check('1.96 (server): back into a map already loaded, there is no loading screen', seen == 0 and r.evaluate("() => game.warm.why.quick") == q0 + 1 and r.evaluate("() => game.world.enemies.length") > 3, [seen, r.evaluate("() => game.warm.why")])
    r.screenshot(path=str(out / '06-quick-map.png'))
    check('no errors in the pages', not errs)
    b.close()
sys.exit(1 if fails else 0)
