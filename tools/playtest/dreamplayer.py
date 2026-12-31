# (2.111.4) A dream, played as a person plays it: the lessons on, a real mouse, and only what the screen says. It right-clicks where the arrows lead, goes to another window
# and comes back twice, and fails when a goal has no plain instruction, no marker, or a lesson over it. Ko Ko: "please test as a real player".
#   python3 tools/playtest/dreamplayer.py <?try id> [pictures] [graphics]
import mimetypes, pathlib, re, sys, time, urllib.parse
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; DIST = ROOT / 'dist'; WHAT = sys.argv[1]; OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/dreamplayer'); OUT.mkdir(parents=True, exist_ok=True); GFX = sys.argv[3] if len(sys.argv) > 3 else 'lowest'
src = (ROOT / 'tools/playtest/newplayer.py').read_text(); CLOCK = re.search(r'CLOCK = """(.*?)""" % a.cls', src, re.S).group(1).replace("'%s'", "'rogue'").replace("graphics: 'lowest'", f"graphics: '{GFX}'")
TAB = "window.__hid = false; for (const [k, f] of [['hidden', () => window.__hid], ['visibilityState', () => (window.__hid ? 'hidden' : 'visible')]]) Object.defineProperty(document, k, { get: f }); window.__tab = (v) => { window.__hid = v; dispatchEvent(new Event(v ? 'blur' : 'focus')); document.dispatchEvent(new Event('visibilitychange')); };"
S = """() => { const q = (s) => document.querySelector(s), g = window.game; if (!g || !g.world || !g.world.player) return { mode: g && g.mode }; const w = g.world, p = w.player, seen = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
 const L = g.dreamLead ? g.dreamLead() : null, at = L ? g.renderer.project(L.x, 0.2, L.z) : null, near = w.enemies.filter((e) => !e.dead && !e.gone).map((e) => ({ d: Math.hypot(e.x - p.x, e.z - p.z), at: g.renderer.project(e.x, 0.6, e.z) })).sort((a, b) => a.d - b.d)[0];
 return { mode: g.mode, load: g.scene.state().load, on: document.body.classList.contains('dreaming'), dark: !!q('#dream.dark'), up: !!q('#dream [data-up]'), goal: (q('#dream .dr-goal b') || {}).innerText || '', do: (q('#dream .dr-do') || {}).innerText || '', n: (q('#dream .dr-n') || {}).innerText || '', tut: seen(q('#tutor')) && !q('#tutor').classList.contains('hidden') ? g.tutor.active : null,
 line: (q('#moment.on #moment-line') || {}).innerText || '', lead: at, d: L && L.d, foe: near, beacon: !!(g.renderer.beacon && g.renderer.bcn && g.renderer.bcn.g.visible), edge: !!q('#guide-edge.on'), x: p.x, z: p.z, hero: g.renderer.project(p.x, 1, p.z), move: !!p.moveTarget }; }"""
bad = []; n = 0
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_page(viewport={'width': 1280, 'height': 720}); J = pg.evaluate; pg.on('pageerror', lambda e: bad.append('error: ' + str(e)[:200]))
    def h(r):
        p = urllib.parse.urlparse(r.request.url).path.lstrip('/') or 'index.html'
        try: r.fulfill(path=str(DIST / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
        except Exception: r.fulfill(status=404, body='')
    pg.route('**/*', h); pg.add_init_script(CLOCK + TAB); pg.goto('http://g.local/index.html?try=' + WHAT, wait_until='commit'); pg.wait_for_function("() => document.body.classList.contains('dreaming')", timeout=240000); pg.wait_for_function('() => !game.scene.state().load', timeout=240000)
    J("() => { const G = game.renderer; for (const o of [G.post, G.renderer]) if (o && o.render) { const f = o.render.bind(o); o.render = (...a) => { if (!window.__skip) return f(...a); }; } __holdOn(); }")
    def shot(name):
        global n
        n += 1; pg.screenshot(path=str(OUT / f"{n:03d}_{re.sub(r'[^a-z0-9]+', '_', name.lower())[:44]}.jpg"), type='jpeg', quality=82, timeout=120000)
    def step(sec): J('(k) => __step(k, true)', max(1, int(sec * 60)))
    last = ''; goals = []; since = 0; tabs = 0; T0 = time.time(); ki = 0; stuck = 0; nn = ''
    while time.time() - T0 < 1500:
        s = J(S)
        if s.get('mode') not in ('play', None): bad.append(f"a window came by itself: {s['mode']}"); shot('window_' + str(s['mode'])); pg.keyboard.press('Escape'); step(0.3); continue
        if s.get('tut'): bad.append(f"a lesson over the dream: {s['tut']}"); shot('lesson'); J('() => game.tutor.skip()'); continue
        if s.get('up'): shot('end'); break
        if not s.get('on'): break
        if s['dark']: step(0.2); pg.wait_for_timeout(250); (pg.wait_for_timeout(400), shot('dark')) if last != 'dark' else None; last = 'dark'; pg.mouse.click(640, 600); continue
        if s['line']:
            if s['line'] != last:
                last = s['line']; ('midnight' in last and (step(0.05), pg.wait_for_timeout(700), shot('strike'))); step(1.6); shot('line_' + last[:30])
            else: step(1.1)
            pg.mouse.click(300, 250); step(0.1); pg.wait_for_timeout(30); continue
        if not s['goal']: step(0.2); pg.wait_for_timeout(60); continue
        if s['goal'] != last:
            last = s['goal']; goals.append(last); since = 0; step(1.2); s = J(S); print(len(goals), last, '|', s['do'].replace('\n', ' '), '| marker', s['beacon'], 'edge', s['edge'], flush=True); shot('goal_' + last)
            if not s['do']: bad.append('nothing says what to do: ' + last)
            if s.get('lead') and s['d'] > 1.7 and not (s['beacon'] or s['edge']): bad.append('no marker: ' + last)
            if not (0 < s['hero']['x'] < 1280 and 0 < s['hero']['y'] < 720): bad.append('the hero is out of the picture: ' + last)
        since += 1
        if since in (4, 24) and tabs < 6: tabs += 1; J('() => __tab(true)'); pg.wait_for_timeout(300); J('() => __tab(false)'); step(0.2); s = J(S); shot(f'back{tabs}'); s['mode'] != 'play' and bad.append('back from another window: ' + s['mode'])
        if since % 40 == 20: shot('during_' + last)
        if 'just before each blow' in s['do']: pg.keyboard.press('Space'); step(0.45); continue_ = True
        elif s.get('foe') and s['foe']['d'] < 9:
            a = s['foe']['at']; pg.mouse.move(min(1270, max(5, a['x'])), min(700, max(5, a['y']))); pg.keyboard.press('qwerasdf'[ki % 8]); ki += 1
            if ki % 3 == 0: pg.mouse.click(min(1270, max(5, a['x'])), min(700, max(5, a['y'])), button='right')
            step(0.35)
        elif s.get('lead') and s['d'] > 1.2: a = s['lead']; H = s['hero']; dx, dy = a['x'] - H['x'], a['y'] - H['y']; k = min(1, 230 / max(1, (dx * dx + dy * dy) ** 0.5)); pg.mouse.click(min(1250, max(20, H['x'] + dx * k)), min(700, max(20, H['y'] + dy * k)), button='right'); step(0.3) # along the arrows, never under a button
        else: step(0.4)
        if s['n'] != nn: nn = s['n']; stuck = 0
        stuck += 1
        if stuck > 400: bad.append('stuck: ' + last + ' ' + s['n']); shot('stuck'); break
    b.close()
print(len(goals), 'goals,', len(bad), 'bad'); [print('  BAD', x) for x in dict.fromkeys(bad)]; sys.exit(1 if bad else 0)
