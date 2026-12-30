# (2.103.0) The first mount, as a player comes by it: the quest by Go alone, its lesson, a long walk that puts them on it and lets them off, the window.  python3 -I test/mounts-flow.py dist
import pathlib, urllib.parse, mimetypes, sys
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent.parent; ROOT = HERE / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
src = (HERE / 'tools/playtest/newplayer.py').read_text(); i = src.index('CLOCK = """') + 11; CLOCK = src[i:src.index('""" %', i)].replace('%s', 'archer')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''), flush=True)
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); J = pg.evaluate
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.route('http://g.local/**', handle); pg.add_init_script(CLOCK)
    pg.goto('http://g.local/index.html?lessons'); pg.wait_for_function('() => window.game', timeout=90000); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(800); J("() => game.quickMake()"); pg.wait_for_timeout(3000)
    ready = "() => game.world && game.world.player && !game.scene.state().load && ['play', 'talk'].includes(game.mode)"
    pg.wait_for_function(ready, timeout=120000)
    J("""() => { const w = game.world, p = w.player; p.level = 12; p.ap && (p.ap.free = 0); w.recalcStats(); p.hp = p.stats.maxHp; for (const q of ['road', 'husks']) p.quests[q] = { s: 'done', n: 1 }; p.quests.job1_archer = { s: 'done', n: 1 };
      p.visited.push('greenwood', 'thistledown'); p.quests.somebodyshog = { s: 'active', n: 0 }; w.questStamp++; if (game.tutSeen) for (const t of ['quests', 'gear', 'stats', 'jobadv', 'skills', 'go', 'minimap']) game.tutSeen.add(t); }"""); pg.wait_for_timeout(1500)
    skip = "() => { const t = document.querySelector('#tutor:not(.hidden)'); if (t && !/Riding|ride|Turnip/i.test(t.innerText)) { const s = [...t.querySelectorAll('button')].find((x) => /skip/i.test(x.textContent)); if (s) s.click(); } }"
    st = "() => { const w = game.world, p = w.player; return { map: w.map.id, x: Math.round(p.x), z: Math.round(p.z), m: p.mnt && p.mnt.s, q: p.quests.somebodyshog, mode: game.mode, t: Math.round(w.time), tut: (document.querySelector('#tutor:not(.hidden)') || {}).innerText }; }"
    def go(words):
        J("() => { const a = document.querySelector('#quest-track [data-tab=\"all\"]'); if (a) a.click(); }"); pg.wait_for_timeout(400)
        return J("(words) => { const r = [...document.querySelectorAll('#quest-track .qt')].find((e) => e.innerText.includes(words)); const g = r && r.querySelector('.qt-go'); if (g) g.click(); return r ? r.innerText.slice(0, 120) : document.querySelector('#quest-track').innerText.slice(0, 300); }", words)
    def until(cond, n=160, again=None):
        for k in range(n):
            pg.wait_for_timeout(500); s = J(st); J(skip)
            if cond(s): return s
            if again and k % 24 == 23: again()
        return s
    print(go("Somebody's Hog")); s = until(lambda s: s['q'].get('n') or s['q']['s'] != 'active' or s['q'].get('ready'), 200, lambda: go("Somebody's Hog"))
    check('Go leads to the hog, and it is met', s['map'] == 'thistledown' and (s['q'].get('n') or s['q'].get('ready')), s)
    print(go("Somebody's Hog")); s = until(lambda s: s['q']['s'] == 'done' or s['mode'] == 'talk', 200, lambda: go("Somebody's Hog")); print(s)
    J("() => { const b = [...document.querySelectorAll('#talk-quests button, #talk button')].find((x) => /complete|hand|finish|done|reward/i.test(x.textContent) && !x.disabled); if (b) b.click(); }"); pg.wait_for_timeout(1500)
    print(J("() => [...document.querySelectorAll('#talk button')].map((b) => b.textContent.trim().slice(0, 40)).filter(Boolean)"))
    s = until(lambda s: s['q']['s'] == 'done', 20); check('Pip hands him over', s['q']['s'] == 'done', s)
    pg.keyboard.press('Escape'); s = until(lambda s: s['tut'] and 'Press Y' in s['tut'], 60); check('the lesson comes, and says Y', bool(s['tut']) and 'Press Y' in s['tut'], s)
    pg.keyboard.press('y'); s = until(lambda s: s['m'] == 'on', 20); check('Y: on', s['m'] == 'on', s)
    pg.wait_for_timeout(600); print(J(st)['tut']); pg.keyboard.press('e'); pg.wait_for_timeout(900); s = J(st); check('E: the lesson goes on', 'fight' in (s['tut'] or ''), s)
    J("() => { const n = [...document.querySelectorAll('#tutor button')].find((x) => /next|got|done|finish/i.test(x.textContent)); if (n) n.click(); }"); pg.wait_for_timeout(600)
    pg.keyboard.press('y'); s = until(lambda s: not s['m'], 12); check('Y again: off', not s['m'], s)
    J("() => { const w = game.world; w.loadMap('greenwood', 'town'); }"); pg.wait_for_timeout(3000); pg.wait_for_function(ready, timeout=120000)
    J("() => { const w = game.world, p = w.player, D = w.map.portals.find((q) => q.to === 'thistledown'), T = w.map.portals.find((q) => q.to === 'town'); w.enemies.length = 0; w.camps = []; p.x = p.px = T.x * 0.85; p.z = p.pz = T.z * 0.85; p.visited = p.visited.filter((m) => m !== 'thistledown'); document.dispatchEvent(new CustomEvent('go-map', { detail: { id: 'thistledown' } })); }"); rode = []
    for _ in range(240):
        pg.wait_for_timeout(250); s = J(st); rode.append(s['m']); J(skip)
        if s['map'] == 'thistledown' and s['mode'] == 'play': break
    check('Go gets on by itself for a long walk', 'on' in rode, [rode.count('on'), rode.count(None), s])
    s = until(lambda s: not s['m'], 40); check('and gets off when it is there', not s['m'] and s['map'] == 'thistledown', s)
    check('no page errors', not errs, errs[:3]); b.close()
print('FAILED' if fails else 'ALL PASSED'); sys.exit(1 if fails else 0)
