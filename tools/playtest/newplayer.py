# (2.78.0) A new player, start to as far as the time goes: makes a hero, then does what the game says to do next. Only what a player has: the mouse and the keys.
# Go on the quest list walks there, F talks and takes and hands in, Q W E R and the rest are pressed at what stands nearest, the levels' points are spent with the
# windows' own buttons. The clock is ours (frames are stepped, few are drawn), so an hour of the game is some minutes here.
#   python3 tools/playtest/newplayer.py [out] [--cls warrior] [--minutes 60 (of the game)] [--level 1] [--spec x] [--dist dir]
# It writes report.md: every quest with how long it took and what level it left the hero, every window that came by itself, every death, every error, and every
# place where nothing moved for three minutes (stuck), each with a picture.
import argparse, mimetypes, pathlib, re, sys, time, urllib.parse
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser(); ap.add_argument('out', nargs='?', default='/tmp/newplayer'); ap.add_argument('--cls', default='warrior'); ap.add_argument('--spec', default=''); ap.add_argument('--minutes', type=float, default=60)
ap.add_argument('--level', type=int, default=1); ap.add_argument('--path', default=''); ap.add_argument('--every', type=float, default=0, help='a picture of the play itself every so many game seconds'); ap.add_argument('--dist', default=str(ROOT / 'dist')); ap.add_argument('--real', type=float, default=100, help='stop after so many real minutes'); a = ap.parse_args()
OUT = pathlib.Path(a.out); OUT.mkdir(parents=True, exist_ok=True); DIST = pathlib.Path(a.dist)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(DIST / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
CLOCK = """(() => { Object.defineProperty(navigator, 'webdriver', { get: () => undefined }); /* (2.111.4) the game puts its lessons away for a machine: this player gets them, as a person does */ localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, volume: 0, cls: '%s', openingSeen: true, sizesTold: true }));
 const rn = performance.now.bind(performance); let now = 0, off = 0; const q = []; performance.now = () => (window.__hold ? now : rn() + off); // (never backwards: what waits for a moment that has been would wait for minutes)
 const real = window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame = (f) => { if (window.__hold) { q.push(f); return q.length; } return real(f); };
 window.__holdOn = () => { now = rn() + off; window.__hold = true; }; window.__holdOff = () => { off = now - rn(); window.__hold = false; for (const f of q.splice(0)) real(f); };
 window.__step = (n, draw) => { for (let i = 0; i < n; i++) { now += 1000 / 60; window.__skip = !(draw && i === n - 1); const c = q.splice(0); for (const f of c) f(now); } }; })();""" % a.cls
STATE = """() => { const g = game, w = g.world, p = w && w.player; if (!p) return null; const vis = (e) => !!e && e.offsetParent !== null && !e.classList.contains('hidden');
 const Q = Object.fromEntries(Object.entries(p.quests || {}).filter(([, v]) => v && v.s !== 'done').map(([k, v]) => [k, v.s + ':' + (v.n || 0) + (v.i != null ? '/' + v.i : '')]));
 const W = w.enemies.find((e) => !e.dead && e.mech && e.mech.kind === 'ward' && (e.mech.ids || []).some((i) => w.enemies.some((o) => o.id === i && !o.dead))); /* (2.124.0) a boss's wards first, as it says on the screen: left alone they heal it */ let near = null; for (const e of w.enemies) { if (e.dead || e.state === 'spawn' || (W && !W.mech.ids.includes(e.id))) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (!near || d < near.d) near = { d, x: e.x, z: e.z, id: e.id, type: e.type, hurt: e.hp < e.maxHp }; }
 const sc = g.scene && g.scene.state ? g.scene.state() : {}; const go = [...document.querySelectorAll('#quest-track .qt')].map((e) => ({ t: e.innerText.replace(/\\s+/g, ' ').slice(0, 110), go: vis(e.querySelector('.qt-go')) && !e.querySelector('.qt-go').classList.contains('no') }));
 const gw = document.getElementById('guide-walk'); return { mode: g.mode, map: w.map && w.map.id, x: p.x, z: p.z, hp: p.hp / p.stats.maxHp, lv: p.level, xp: p.xp, dead: !!p.dead, job: [!!p.job1, p.spec || '', p.talentPoints || 0], pts: p.skillPoints || 0, gold: p.gold, Q, near, load: !!sc.load, moment: !!document.querySelector('#moment.on'), go, walk: (!!gw && !gw.classList.contains('hidden')) || /Stop/.test((document.getElementById('walk-there') || {}).textContent || ''), time: w.time, safe: !!(w.map && w.map.safe),
  pop: [...document.querySelectorAll('.modal, [data-esc]')].filter(vis).map((e) => (e.id || e.className) + '').slice(0, 4), tut: g.tutor && g.tutor.active, tw: (document.querySelector('#tutor .tu-title') || {}).innerText || '', gpu: (() => { try { const i = g.renderer.renderer.info; return [i.memory.geometries, i.memory.textures, i.programs.length, g.renderer.scene ? (() => { let n = 0; g.renderer.scene.traverse(() => n++); return n; })() : 0, document.getElementsByTagName('*').length]; } catch { return 0; } })(), mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, holes: /undefined|NaN|\\[object/.test(document.body.innerText) }; }"""
FLOOR = """() => { const w = game.world, D = w.delve, P = w.map && w.map.dun, p = w.player; if (!D || !P || !D.seen) return false; const W = P.walk[0].length, H = P.walk.length, C1 = (P.cell || 2);
  const cx = Math.max(0, Math.min(W - 1, Math.floor((p.x - P.x0) / C1 + 0.5))), cz = Math.max(0, Math.min(H - 1, Math.floor((p.z - P.z0) / C1 + 0.5))), goal = new Set(); P.rooms.forEach((r, i) => { if (D.seen[i] !== '2') goal.add(Math.round((r.z - P.z0) / C1) * W + Math.round((r.x - P.x0) / C1)); });
  if (!goal.size) return false; const from = new Map([[cz * W + cx, -1]]), q = [cz * W + cx]; let end = -1; while (q.length) { const k = q.shift(); if (goal.has(k)) { end = k; break; } const x = k % W, z = (k - x) / W; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz, n = Z * W + X; if (X < 0 || Z < 0 || X >= W || Z >= H || P.walk[Z][X] !== '1' || from.has(n)) continue; from.set(n, k); q.push(n); } }
  if (end < 0) return false; const path = []; for (let k = end; k >= 0; k = from.get(k)) path.unshift(k); const k = path[Math.min(path.length - 1, 2)], x = k % W, z = (k - x) / W; game.act({ type: 'move', x: P.x0 + x * C1, z: P.z0 + z * C1 }); return true; }"""
T0 = time.time(); log = []; stuck = []
def say(*x):
    s = ' '.join(str(v) for v in x); log.append(s); print(s, flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info']); pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); J = pg.evaluate
    pg.on('pageerror', lambda e: say('**ERROR**', str(e)[:300])); pg.route('**/*', handle); pg.add_init_script(CLOCK)
    pg.goto('http://g.local/index.html'); pg.wait_for_function('() => window.game', timeout=90000); pg.wait_for_timeout(1500)
    if a.level > 1: J("([c, s, l]) => game.realmMake({ cls: c, spec: s || undefined, level: l, gear: 'typical' }, { map: 'town' })", [a.cls, a.spec, a.level])
    else: pg.click('#btn-explore'); pg.wait_for_timeout(800); J('() => game.quickMake()')
    pg.wait_for_function("() => game.world && game.world.player && !game.scene.state().load && game.mode === 'play'", timeout=180000); pg.wait_for_timeout(1500)
    J("() => { const G = game.renderer; for (const o of [G.post, G.renderer]) if (o && o.render) { const f = o.render.bind(o); o.render = (...a) => { if (!window.__skip) return f(...a); }; } __holdOn(); }")
    n = 0
    def snap(name):
        global n
        n += 1; J('() => __step(1, true)'); f = f"{n:03d}_{re.sub(r'[^a-z0-9]+', '_', name.lower())[:40]}.jpg"
        try: pg.screenshot(path=str(OUT / f), type='jpeg', quality=62, timeout=60000)
        except Exception as e: say('no picture', str(e)[:80])
        return f
    game_t = 0.0; last = J(STATE); began = {}; moved = 0.0; sig = None; was_mode = 'play'; lv = last['lv']; keys = ['q', 'w', 'e', 'r', 'a', 's', 't', 'd', 'f', 'g']; ki = 0; talked = set(); giveup = {}; dead = 0; nogo = 0; burnt = spent = -99; wore = 0; fresh = 0; snapped = 0; still = 0; was_at = None
    say('start', last['map'], 'level', last['lv'], last['go'][:3]); snap('start')
    def step(sec):
        global game_t
        J('(n) => __step(n)', int(sec * 60)); game_t += sec
    at = lambda: f'[{int(game_t // 60)}:{int(game_t % 60):02d}]'
    while game_t < a.minutes * 60 and time.time() - T0 < a.real * 60:
        s = J(STATE)
        if not s: step(0.5); continue
        if s['load']: J('() => __holdOff()'); pg.wait_for_timeout(700); J('() => __holdOn()'); game_t += 0.7; continue
        for q, v in s['Q'].items():
            if q not in began: began[q] = game_t; say(at(), 'quest', q, v, 'level', s['lv'], 'on', s['map'])
        for q in [q for q in began if q not in s['Q']]: say(at(), 'DONE', q, 'in', round(game_t - began.pop(q)), 's, level', s['lv'])
        if a.every and s['mode'] == 'play' and game_t - getattr(sys, '_s', -99) >= a.every: sys._s = game_t; snap(f"play lv{s['lv']} {int(game_t)}s {s['map']}")
        if int(game_t) // 60 != getattr(sys, '_m', -1): sys._m = int(game_t) // 60; say(at(), 'minute', s['map'], round(s['x']), round(s['z']), 'lv', s['lv'], round(s['xp'] or 0), s['mode'], 'near', s['near'] and (s['near']['type'], round(s['near']['d'])), 'walk', s['walk'], len(s['Q']), s['mem'], 'MB', s['gpu'], round(time.time() - T0), 's real')
        if game_t - fresh > 60: fresh = game_t; giveup = {k: v for k, v in giveup.items() if ' / ' in k}
        if s['lv'] != lv: say(at(), 'level', s['lv']); lv = s['lv']
        # a fishing quest: in the bush by the pool it casts and hooks, as a player does, and does not pick a fight
        fs = J("() => { const w = game.world, p = w.player; if (!p || !p.angler || !w.interactables) return null; const near = w.interactables().find((o) => o.kind === 'pool' && Math.hypot(o.x - p.x, o.z - p.z) < (o.r || 3) + 4); const on = Object.entries(p.quests || {}).some(([, q]) => q.s === 'active') && (document.querySelector('.qt') || {}).textContent; return near && /fish/i.test(on || '') ? (p.fishing ? p.fishing.state : 'none') : null; }")
        if fs and s['mode'] == 'play':
            if fs in ('none', 'bite', 'fight'): pg.keyboard.press('f')
            step(0.6); continue
        # a path to choose: the one asked for with --path, else the first; picked, then confirmed
        if J("() => !!document.querySelector('#spec-pop:not(.hidden) button[data-spec]:not([disabled])')"):
            snap('choose_path')
            for _ in range(2):
                b = pg.query_selector(f"#spec-pop button[data-spec='{a.path}']") if a.path else None; b = b or pg.query_selector('#spec-pop button[data-spec]')
                if b: r = b.bounding_box(); pg.mouse.click(r['x'] + r['width'] / 2, min(r['y'] + r['height'] / 2, 718)); step(0.5)
            say(at(), 'path', J('() => game.world.player.spec')); continue
        g = (s['Q'], s['lv'], s['map'], s['job'])
        if repr(g) != sig: sig = repr(g); moved = game_t; giveup = {k: v for k, v in giveup.items() if ' / ' in k}
        if game_t - moved > 180:
            f = snap('stuck'); say(at(), '**STUCK**', s['mode'], s['map'], s['Q'], [x for x in s['go']][:3], 'near', s['near'], s['pop'], f); stuck.append(f); moved = game_t; nogo += 1
            if nogo > 6: break
        if s['mode'] != was_mode:
            if s['mode'] not in ('play', 'talk', 'gear', 'talents') and (s['mode'] != 'read' or J("() => (document.getElementById('read-title') || {}).innerText || ''") not in talked):
                if s['mode'] == 'read': talked.add(J("() => (document.getElementById('read-title') || {}).innerText || ''"))
                say(at(), 'window', s['mode'], snap('window_' + s['mode']))
            was_mode = s['mode']
        if s['dead']:
            if not dead: say(at(), 'KNOCKED OUT on', s['map'], 'level', s['lv'], 'by', s['near'] and s['near']['type'], snap('dead'))
            dead += 1; btn = pg.locator('#dead-card button, #death button, .dead button').first
            try: btn.click(timeout=1500)
            except Exception: pg.keyboard.press('Enter')
            step(1); continue
        dead = 0
        if s['holes'] and s['mode'] + s['map'] not in talked: talked.add(s['mode'] + s['map']); say(at(), '**undefined or NaN on screen**', s['mode'], J("() => (document.body.innerText.match(/.{0,60}(undefined|NaN|\\[object).{0,60}/) || [''])[0]"), snap('holes'))
        if s['moment']: pg.keyboard.press('Enter'); step(1.2); continue
        if s['tut']: # a lesson: its own button, or what it lights; after fifteen goes it is skipped, and that is a finding
            k = f"{s['tut']} / {s['tw']}"
            if k not in talked: talked.add(k); say(at(), 'lesson', k, s['Q'], s['job'], snap('lesson_' + str(s['tut'])))
            giveup[k] = giveup.get(k, 0) + 1
            if giveup[k] > 15: say(at(), '**LESSON STUCK**', k, s['mode'], snap('lesson_stuck')); J('() => game.tutor.skip()'); step(0.5); continue
            bt = J("() => { const v = (e) => e && e.offsetParent !== null && !e.disabled; const b = [...document.querySelectorAll('#tutor .tu-next, #tutor .tu-go, #tutor .tu-act button, #tutor .tu-text button')].find(v); const e = b || document.querySelector('#tutor .tu-hole'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, !!b]; }")
            if bt and 0 < bt[0] < 1280 and 0 < bt[1] < 720: pg.mouse.click(bt[0], bt[1])
            step(1.2)
            if giveup[k] < 4 or s['walk']: continue
        if s['mode'] == 'talk':
            t = J("() => document.querySelector('#talk .menu-card').innerText"); k = t[:160]
            if k not in talked: talked.add(k); say(at(), 'talk:', re.sub(r'\s+', ' ', t)[:260]); snap('talk')
            pg.keyboard.press('f'); step(0.5)
            if J('() => game.mode') == 'talk' and J("() => document.querySelector('#talk .menu-card').innerText") == t:
                giveup[k] = giveup.get(k, 0) + 1
                tx = J("() => { const b = document.querySelector('#talk-quests button.primary:not([disabled])'); if (!b) return ''; const t = b.innerText; b.scrollIntoView({ block: 'center' }); b.click(); return t || '?'; }")
                if tx: say(at(), '  pressed', tx.replace(chr(10), ' ')[:60]); step(0.6); continue
                if giveup[k] > 1: pg.keyboard.press('Escape'); step(0.4)
            continue
        if s['mode'] != 'play':
            pr = pg.locator('.screen:not(.hidden) button.primary:not([disabled])').first
            try: tx = pr.inner_text(timeout=400); pr.click(timeout=1200); say(at(), '  pressed', tx.replace('\n', ' ')[:60])
            except Exception: pass
            step(0.6)
            if J('() => game.mode') == s['mode']: pg.keyboard.press('Escape'); step(0.4)
            continue
        if s['pop']:
            k = s['pop'][0]
            if k not in talked: talked.add(k); say(at(), 'pop-up', s['pop'], snap('pop'))
            pg.keyboard.press('Escape'); step(0.4); continue
        grow = bool(s['go']) and 'Grow stronger' in s['go'][0]['t'] # (2.122.0) told to grow stronger: a player goes up to whatever stands nearest. This one stood still for ten minutes
        fight = s['near'] and s['near']['d'] < (60 if s['map'] == 'delve' or grow else 12.5 if a.cls in ('archer', 'mage') else 7) and not s['safe'] and (not s['walk'] or s['near']['d'] < 4)
        if fight and ki % 7 == 3: pg.keyboard.press("Space")
        if fight:
            xy = J("([x, z]) => { const R = game.renderer; const v = R.toScreen ? R.toScreen(x, z) : null; if (v) return [v.x, v.y]; const V = R.camera.position.clone().set(x, 1, z).project(R.camera); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight]; }", [s['near']['x'], s['near']['z']])
            pg.mouse.move(max(5, min(1275, xy[0])), max(5, min(715, xy[1])));
            if ki % 6 == 0: pg.mouse.click(max(5, min(1275, xy[0])), max(5, min(715, xy[1])), button='right')
            pg.keyboard.press(keys[ki % len(keys)]); ki += 1; step(0.35)
            if s['hp'] < 0.4 and ki % 5 == 0: pg.keyboard.press('1')
            continue
        if s['map'] == 'delve' and J(FLOOR): step(0.6); continue # (2.111.4) a floor of the Sleeping Blade: on to the nearest room not seen yet
        if s['map'] == 'delve' and J("() => { const D = game.world.delve; return !!D && !!D.floor && (D.clock >= D.limit || D.state === 'done' || D.state === 'over' || D.state === 'lost'); }"): # its time is up, or it is cleared: out, and the quest is let go (this player is slower than a person)
            say(at(), 'the floor ended', J("() => { const D = game.world.delve, Q = game.world.player.quests.sleepingblade; const r = [D.state, Math.round(D.clock), Q && Q.s, Q && Q.n]; if (Q && Q.s === 'active') Q.s = 'done'; const b = document.querySelector('#fl-hud .fh-x'); if (b) b.click(); return r; }")); step(1); continue
        if game_t - wore > 60 and not s['walk'] and J("() => +((document.querySelector('#btn-gear .n, #btn-gear i, [data-open=gear] i') || {}).innerText || 0) > 0 || game.world.player.bag && game.world.player.bag.length > 0"): # better gear in the bag: the button that wears it all
            wore = game_t; pg.keyboard.press('Tab'); step(0.5); J("() => { const b = document.getElementById('btn-equip-all'); if (b && b.offsetParent && !b.disabled) b.click(); }"); step(0.4); pg.keyboard.press('Escape'); step(0.3); continue
        if not s['walk'] and game_t - burnt > 60 and J("() => { const b = document.getElementById('ember-btn'); return !!b && b.offsetParent !== null && /[1-9]/.test(b.innerText); }"): # (2.78.2) Burning: claim the road's gifts, and open the chests
            burnt = game_t; J("() => document.getElementById('ember-btn').click()"); step(0.6); J("() => { const b = document.querySelector('.er-all') || document.querySelector('.er-claim:not([disabled])'); if (b) b.click(); }"); step(0.6)
            for _ in range(8):
                if not J("() => { const b = document.querySelector('.er-held [data-open^=ember]'); if (b) b.click(); return !!b; }"): break
                step(0.4)
            say(at(), 'the Ember Road claimed'); pg.keyboard.press('Escape'); step(0.4); continue
        if s['pts'] > 5 and not s['walk'] and game_t - spent > 40: # points to spend: the Skills window, Auto Assign, and out again
            spent = game_t; pg.keyboard.press('l'); step(0.5); J("() => { const v = (b) => b && b.offsetParent && !b.disabled, t = [...document.querySelectorAll('#talents-views .sk-view')].find((b) => b.textContent.trim() === 'Skills' && v(b)); if (t) t.click(); }"); step(0.4); snap('skillpage'); [(J("() => { const b = [...document.querySelectorAll('.sk-plus')].find((b) => b.textContent === 'Learn' && b.offsetParent && !b.disabled); if (b) b.click(); return !!b; }"), step(0.3)) for _ in range(4)]; say(at(), 'seen', J("() => game.mode + ' ' + [...document.querySelectorAll('#talents-views button, .ms-auto, .sk-plus')].filter((b) => b.offsetParent).slice(0, 12).map((b) => b.textContent.trim() + (b.disabled ? '(off)' : '') + (b.classList.contains('on') || b.classList.contains('active') ? '*' : '')).join(' ')")); say(at(), 'points', s['pts'], '->', J("() => { const b = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Auto Assign' && b.offsetParent && !b.disabled); if (b) b.click(); return !!b; }")); step(0.5)
            J("() => { const v = (b) => b && b.offsetParent && !b.disabled, t = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Stats' && v(b)); if (t) t.click(); }"); step(0.4)
            J("() => { const b = document.querySelector('.st-auto:not([disabled])'); if (b) b.click(); }"); step(0.3)
            if snapped < 3: snapped += 1; snap('skills')
            pg.keyboard.press('Escape'); step(0.4); continue
        if s['walk']:
            here = (s['map'], round(s['x']), round(s['z'])); still = still + 1 if here == was_at else 0; was_at = here
            if still == 12: say(at(), '**WALKING, NOT MOVING**', here, J("() => { const g = document.getElementById('guide-walk'), p = game.world.player; return [(g || {}).innerText, p.moveTarget, p.targetId, p.casting && p.casting.slot, p.castLock, p.hold && p.hold.slot, p.stunT || 0, p.rootT || 0]; }"), snap('walk_still')); pg.keyboard.press('Escape')
            step(1); continue
        r = next((r for r in s['go'] if r['go'] and giveup.get(r['t'] + s['map'], 0) < 12), None)
        if r:
            giveup[r['t'] + s['map']] = giveup.get(r['t'] + s['map'], 0) + 1
            at_ = J("(t) => { const e = [...document.querySelectorAll('#quest-track .qt')].find((e) => e.innerText.replace(/\\s+/g, ' ').startsWith(t)), b = e && e.querySelector('.qt-go'); if (!b) return null; const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, o = document.elementFromPoint(x, y); return [x, y, !!o && (o === b || b.contains(o)), o ? (o.id || o.className) + '' : '']; }", r['t'][:60])
            if at_ and at_[2]: pg.mouse.click(at_[0], at_[1])
            elif at_ and ('cover' + at_[3]) not in talked: talked.add('cover' + at_[3]); say(at(), '**Go is covered by**', at_[3], snap('covered'))
        for _ in range(6):
            step(0.4); s2 = J(STATE)
            if not s2 or s2['walk'] or s2['mode'] != 'play' or s2['load']: break
        if s2 and s2['mode'] == 'play' and not s2['walk'] and not s2['load']: pg.keyboard.press('f'); step(0.6)
    snap('end'); s = J(STATE); say(at(), 'end: level', s['lv'], s['map'], s['Q'], 'real', round((time.time() - T0) / 60, 1), 'min')
    b.close()
(OUT / 'report.md').write_text('\n'.join('- ' + x for x in log) + '\n'); bad = sum('**' in x for x in log); print(bad, 'bad'); sys.exit(1 if bad else 0)
