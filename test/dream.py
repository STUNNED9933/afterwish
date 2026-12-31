# (2.94.0) The first dream (src/lives/berserker1.js), from the Journal to waking up, in the real page. python3 -I test/dream.py dist [shots]
import os, pathlib, urllib.parse, mimetypes, sys, json
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # noqa: F401 (waits for the loading screen, as a player does)
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist'); SHOTS = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails, n = [], [0]; LONG = os.environ.get('LONG'); LIFE = os.environ.get('LIFE', 'berserker'); SMALL, BIG, WANT = {'whalesinger': ('Voice', 'Twelve Went Out', 2), 'soulstitcher': ('Heart of Death', 'An Hour Early', 2), 'dawnwing': ('Angel of War', 'Ten Minutes', 3), 'berserker': ('Kingbreaker', 'A Good Day', 5), 'leymage': ('Oracle of Ruin', 'Ask Me Anything', 3), 'grovekeeper': ('Worldroot', 'Something Under the Ash Tree', 4), 'samurai': ('Edge of Heaven', 'Crab in Your Bed', 3), 'sharpshooter': ('Starpiercer', 'How to Miss', 3), 'assassin': ('Last Witness', 'Eat Something', 3), 'shadowdancer': ('Midnight Crown', 'Where Are Her Shoes?', 3), 'shadowdancer2': ('Midnight Crown', 'Left Foot, Then It Turns', 6), 'corsair': ('Admiral of the Dead', 'Trust Me', 3), 'windrunner': ('Endless Gale', "You're Late", 2), 'pyromancer': ('Undying Sun', 'Two Logs', 3), 'frostbinder': ('Pale Surgeon', 'Just Until I Find It', 3), 'bulwark': ('Wall at World', "What's Your Name?", 3)}[LIFE]
FULL = LIFE if LIFE[-1].isdigit() else LIFE + '1'; LIFE = FULL[:-1]; PART = int(FULL[-1])  # (2.111.0) LIFE=shadowdancer2: a later part, the ones before it dreamed
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1600, 'height': 900}).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'" + ('low' if SHOTS else 'lowest') + "', volume:0, muted:true, cls:'" + {'whalesinger': 'mender', 'soulstitcher': 'mender', 'dawnwing': 'mender', 'leymage': 'mage', 'frostbinder': 'mage', 'pyromancer': 'mage', 'windrunner': 'archer', 'sharpshooter': 'archer', 'assassin': 'rogue', 'shadowdancer': 'rogue', 'corsair': 'rogue', 'grovekeeper': 'archer'}.get(LIFE, 'warrior') + "', viewSouthTold:true, sizesTold:true, openingSeen:true, tips:false, tutorialsOff:true, wrenCall:false}))")
    def shot(name):
        if SHOTS: n[0] += 1; pg.screenshot(path=str(SHOTS / f'{n[0]:02d}-{name}.png'))
    J = pg.evaluate
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500); pg.click('#btn-explore'); pg.wait_for_timeout(500); J("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    J("() => { const w = game.world, p = w.player; p.level = 60; p.spec = '" + LIFE + "'; p.path = '" + LIFE + "'; p.job = 2; p.dreams = {}; for (let i = 1; i < " + str(PART) + "; i++) p.dreams['" + LIFE + "' + i] = 1; w.recalcStats(); window.__gold = p.gold; }"); pg.wait_for_timeout(1500)
    J("() => { for (const t of document.querySelectorAll('#tutor .tu-skip')) t.click(); }")
    pg.keyboard.press('j'); pg.wait_for_timeout(900); pg.click('#jt-story'); pg.wait_for_timeout(500); shot('journal')
    txt = J("() => document.getElementById('journal-dream').innerText"); check('the Journal offers the dream', BIG in txt and 'Close your eyes' in txt, txt[:80].replace('\n', ' '))
    pg.click('#journal-dream button.primary[data-dream]'); pg.wait_for_function("() => document.body.classList.contains('dreaming')", timeout=60000); pg.wait_for_function("() => /" + SMALL + "/.test(document.getElementById('dream').innerText)", timeout=60000); pg.wait_for_timeout(1200); shot('dark'); check('it goes dark, with its name', SMALL in J("() => document.getElementById('dream').innerText"))
    goals, lines, t, last = [], 0, 0, ''
    STATE = "() => { const d = document.getElementById('dream'), m = document.getElementById('moment'); return { on: document.body.classList.contains('dreaming'), dark: d.classList.contains('dark'), goal: (d.querySelector('.dr-goal') || {}).innerText || '', up: !!d.querySelector('[data-up]'), scene: document.body.classList.contains('in-scene'), line: m.classList.contains('on') ? m.innerText : '', mode: game.mode }; }"
    ACT = """() => { const w = game.world, p = w.player, d = document.getElementById('dream'), g = d.querySelector('.dr-goal'), txt = g ? g.innerText : ''; if (game.dreamSpots().length && !w.enemies.some((e) => !e.dead && !e.gone)) { const q = game.dreamSpots()[0]; return w.command({ type: 'move', x: q[0], z: q[1] }); } if (/aside/.test(txt)) { p.autoAttack = false; window.__turn ||= setInterval(() => { const q = game.world.enemies.find((x) => !x.dead); if (q && q.state === 'windup' && q.t > 0.5 && q.named === 'dm_bette') game.world.command({ type: 'parry' }); }, 15); return; } if (/with the captain/.test(txt) && Math.hypot(p.x, p.z + 8.6) > 4) return w.command({ type: 'move', x: 0, z: -9.6 }); if (/up to the gate/.test(txt)) return w.command({ type: 'move', x: 0, z: -9.6 }); if (/Slowly, now/.test(txt)) { if (Math.hypot(p.x - 7.4, p.z + 6.6) > 3) w.command({ type: 'move', x: 6, z: -5.4 }); return; } if (/step back/i.test(txt)) { w.command({ type: 'stop' }); return; } const up = w.enemies.filter((e) => !e.dead && !e.gone), whole = up.filter((e) => e.hp >= e.maxHp), foes = (up.every((e) => e.def.dummy) && whole.length ? whole : up).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), e = foes[0];
      if (/argue/.test(txt) && Math.hypot(p.x - 1, p.z) > 5) return w.command({ type: 'move', x: 1, z: 0 }); const G = game.dreamRing(); if (G && Math.hypot(p.x - G[0], p.z - G[1]) > G[2] - 1.2) return w.command({ type: 'move', x: G[0], z: G[1] + 1.4 }); if (G && !e) return; if (e) { if (!G && Math.hypot(e.x - p.x, e.z - p.z) > 3.2) w.command({ type: 'move', x: e.x, z: e.z }); w.command({ type: 'cast', slot: p.cd.w > 0 ? 'q' : 'w', x: e.x, z: e.z }); } else if (/ring/.test(txt)) w.command({ type: 'move', x: 9, z: -4 }); }"""
    for i in range(1500):
        s = J(STATE)
        if s['up'] or not s['on']: break
        if s['dark']:
            pg.mouse.click(800, 700); pg.wait_for_timeout(500)
        elif s['scene']:
            if s['line'] and s['line'] != last:
                last = s['line']; lines += 1
                if (lines in (1, 2, 4, 7, 8, 13, 17, 20, 27, 30, 32, 36, 37) or PART > 1): pg.wait_for_timeout(900); shot(f'line{lines}')
            pg.keyboard.press('Space'); pg.wait_for_timeout(350)
        elif s['goal']:
            pg.mouse.move(400, 420)
            if not goals or goals[-1] != s['goal'].split('\n')[0]: goals.append(s['goal'].split('\n')[0]); pg.wait_for_timeout(700); shot(f'goal{len(goals)}'); print('  ', goals[-1], flush=True); LONG and (pg.wait_for_timeout(5000), shot('after'))
            J(ACT); pg.wait_for_timeout(300)
        else: pg.wait_for_timeout(200)
    shot('end'); s = J(STATE); check('it is played to its end', s['up'], [i, goals, lines]); check('enough to do in it, and enough said', len(goals) >= WANT and lines >= 15, [len(goals), lines])
    if s['up']: pg.click('#dream [data-up]')
    pg.wait_for_timeout(3000); pg.wait_for_function("() => !document.body.classList.contains('dreaming') && !game.scene.state().load && game.world && !game.world.practice", timeout=90000); pg.wait_for_timeout(3000); shot('awake')
    a = J("() => { const p = game.world.player; return { map: game.world.map.id, dreams: p.dreams, lvl: p.level, gold: p.gold, was: window.__gold, scene: document.body.classList.contains('in-scene'), strays: game.world.map.obstacles.filter((o) => /^l[vx]_/.test(o.id || '')).length }; }")
    check('awake where you were, the same hero, marked and paid', a['map'] == 'town' and a['dreams'].get(FULL) == 1 and a['lvl'] >= 60 and a['gold'] > a['was'] and not a['scene'], a); check('and nobody out of the dream has followed', a['strays'] == 0, a['strays'])
    pg.keyboard.press('j'); pg.wait_for_timeout(800); pg.click('#jt-story'); pg.wait_for_timeout(300); check('and it can be dreamed again', 'Dream it again' in J("() => document.getElementById('journal-dream').innerText")); check('no page errors', not errs, errs[:3])
print(f'dream: {len(fails)} failed'); sys.exit(1 if fails else 0)
