# (28 Dec 2026) What a friend sees: a server of our own, two heroes on one map, one presses skills and both screens are kept side by side. A friend's signature skills were drawn by the code and never sent (2.79.0):
# nothing that ran alone could show it. (A Mender: a dist built with AW_MENDER=1.)    python3 tools/playtest/friendview.py [dist] [out] --cls archer --spec sharpshooter --slots b1,c,b2 [--level 100] [--map greenwood]    --errors: no pictures, only what was sent and what broke
import collections, json, os, pathlib, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
A = sys.argv; opt = lambda n, d: A[A.index(n) + 1] if n in A else d
REPO = pathlib.Path(__file__).resolve().parents[2]; pos = [x for i, x in enumerate(A[1:], 1) if x[:2] != '--' and A[i - 1][:2] != '--']; DIST = pathlib.Path(pos[0] if pos else REPO / 'dist').resolve(); OUT = pathlib.Path(pos[1] if len(pos) > 1 else '/tmp/friendview'); OUT.mkdir(parents=True, exist_ok=True)
CLS, SPEC, SLOTS, LEVEL, MAP = opt('--cls', 'archer'), opt('--spec', 'sharpshooter'), opt('--slots', 'b1').split(','), int(opt('--level', '100')), opt('--map', 'greenwood'); D = '/tmp/friendview-data'; subprocess.run(['rm', '-rf', D]); SLOG = open(OUT / 'server.log', 'w')
ENV = dict(os.environ, AW_MENDER='1' if CLS == 'mender' else '', AFTERWISH_PASSCODE='stun', PORT='8797', GOOGLE_CLIENT_ID='test-client.apps.googleusercontent.com', DATA_DIR=D, PLAYTEST='off', FEEDBACK_FILES='off', CHANNELS='1')
TOK = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"""
const {{ AccountStore }} = await import('{REPO}/game-server/accounts.mjs'), {{ realmHero }} = await import('{REPO}/src/sim/realmhero.js');
const st = new AccountStore('{D}'), out = [];
[['{CLS}', '{SPEC}'], ['warrior', 'bulwark']].forEach(([c, s], i) => {{ const a = st.signIn('google', 'g-friend' + i, 'Friend' + i), h = realmHero({{ cls: c, spec: s, level: {LEVEL}, seed: 7 + i }}); h.name = ['Mona', 'Kiki'][i]; delete h.testHero; st.putChar(a.id, c, h); st.claimName(a.id, c, h.name); out.push(st.newSession(a.id)); }});
st.flush(); console.log(JSON.stringify(out)); process.exit(0);"""], capture_output=True, text=True, check=True, env=ENV).stdout.strip().split('\n')[-1])
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(REPO), env=ENV, stdout=SLOG, stderr=SLOG); web = subprocess.Popen(['python3', '-m', 'http.server', '8798', '--directory', str(DIST)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(3)
errs = []; NEAR = "() => { const w = game.world, p = w.player, e = w.enemies.filter((e) => !e.dead).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; return e ? [e.x, e.z, Math.hypot(e.x - p.x, e.z - p.z)] : null; }"
def come_in(pg):
    pg.goto('http://localhost:8798/index.html?server=ws://127.0.0.1:8797'); pg.wait_for_function('() => window.game && game.mode', timeout=120000)
    for _ in range(60):
        m = pg.evaluate('() => game.mode')
        if m == 'play' and pg.evaluate('() => !!(game.net && game.net.server)'): return
        try:
            if m == 'title': pg.fill('#login-pass', 'stun') if pg.is_visible('#login-pass') else None; pg.click('#btn-login', timeout=3000)
            elif m == 'worlds': pg.click('#world-list .wl-world', timeout=3000)
            elif m == 'chars': pg.click('#chars .ch-start', timeout=3000)
            elif m == 'channels': pg.click('#channel-list .cn-ch', timeout=3000); pg.wait_for_timeout(300); pg.click('#btn-channel-go', timeout=3000)
        except Exception: pass
        pg.wait_for_timeout(700)
    pg.screenshot(path=str(OUT / 'stuck.jpg'), type='jpeg'); sys.exit('could not come in: ' + str(m) + str(errs[:4]))
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']); P = []
        for i in (0, 1):
            pg = b.new_context(viewport={'width': 860, 'height': 540}).new_page(); pg.on('pageerror', lambda e, i=i: errs.append(f'{i}: {e} {(e.stack or str())[:700]}')); pg.on('dialog', lambda d: d.accept())
            pg.add_init_script("window.__noWarm = true; localStorage.setItem('stunned-arena-settings-v1', " + json.dumps(json.dumps({'graphics': 'low' if '--errors' not in A else 'lowest', 'volume': 0, 'muted': True, 'cls': [CLS, 'warrior'][i], 'viewSouthTold': True, 'sizesTold': True, 'openingSeen': True, 'questTrail': False})) + ")")
            pg.add_init_script("localStorage.setItem('stunned-online-v1', " + json.dumps(json.dumps({'http://127.0.0.1:8797': TOK[i]})) + ")")
            pg.add_init_script("window.__shut = []; { const W = window.WebSocket; window.WebSocket = class extends W { constructor(...a) { super(...a); this.addEventListener('close', (e) => window.__shut.push([String(a[0]).slice(-20), e.code, e.reason, e.wasClean, Math.round(performance.now())])); } }; } window.__sigs = []; window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), " + ('140' if '--errors' in A else '60') + "); window.cancelAnimationFrame = clearTimeout;"); P.append(pg); come_in(pg)
        a, w = P
        for pg in P: pg.evaluate("(to) => game.world.command({ type: 'travel', to })", MAP)
        for pg in P: pg.wait_for_function("(m) => game.world && game.world.map && game.world.map.id === m && game.renderer.mapId === m", arg=MAP, timeout=120000)
        for pg in P: pg.wait_for_function("() => !document.body.innerText.includes('SOMEONE YOU WILL MEET') && !(document.getElementById('loading') || { checkVisibility: () => false }).checkVisibility()", timeout=120000); pg.wait_for_timeout(3000)
        w.evaluate("() => { const f = game.renderer.onEvent.bind(game.renderer); game.renderer.onEvent = (ev, wd) => { if (ev.ally) window.__sigs.push(ev.type + (ev.sig ? ':' + ev.sig + ':' + ev.k : '')); return f(ev, wd); }; }")
        for _ in range(40): # to the nearest fight, the friend beside
            n = a.evaluate(NEAR)
            if n and n[2] < 7: break
            if n: [pg.evaluate("([x, z]) => game.world.command({ type: 'move', x, z })", [n[0], n[1]]) for pg in P]
            a.wait_for_timeout(700)
        w.evaluate("() => { const q = game.world.allies()[0], p = game.world.player; if (q) game.world.command({ type: 'move', x: q.x - 2.5, z: q.z + 1.5 }); }"); a.wait_for_timeout(1500)
        print('friends in sight', w.evaluate('() => game.world.allies().map((x) => [x.name, x.spec])'), a.evaluate('() => [game.world.player.spec, game.world.player.level]'), flush=True)
        for pg in P: pg.add_style_tag(content='#hud,#abilities,.labels,#banner,#hint,#feed,#menu-dock{opacity:0!important}')
        for s in SLOTS:
            for _ in range(8): # the friend keeps up: the one who presses fights on by themselves
                far = w.evaluate("() => { const q = game.world.allies()[0], p = game.world.player; if (!q) return 99; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 5) game.world.command({ type: 'move', x: q.x - 2.5, z: q.z + 1.5 }); return d; }")
                if far <= 5: break
                w.wait_for_timeout(500)
            w.evaluate('() => { window.__sigs = []; }'); n = a.evaluate(NEAR) or [0, 0, 0]; '--errors' in A or w.screenshot(path=str(OUT / f'{SPEC}_{s}_0.jpg'), type='jpeg', quality=88)
            *lead, last = s.split('+') # (2.99.1) q+z: Q until z would come out as its combination (the Samurai's moons, the Bulwark's), then z; what the friend was sent is counted from there
            for _ in range(60 if lead else 0): # each again as soon as it is ready, until the last would come out as its combination
                if a.evaluate("(s) => !!(game.world.comboOf && game.world.comboOf(s))", last): break
                was = a.evaluate('() => game.world.player.comboT || 0'); n = a.evaluate(NEAR) or n; a.evaluate("([s, x, z]) => { const p = game.world.player; if (!(p.cd[s] > 0)) game.world.command({ type: 'cast', slot: s, x, z }); }", [lead[0], n[0], n[1]])
                try: a.wait_for_function("(t) => (game.world.player.comboT || 0) !== t", arg=was, timeout=2500) # (it has landed, and this screen knows: these browsers are slow, and one Q too many shuts the moment)
                except Exception: pass
            if lead: w.evaluate('() => { window.__sigs = []; }'); s = last; print('it would come out as', a.evaluate("(s) => (game.world.comboOf(s) || {}).name", s), flush=True)
            a.evaluate("([s, x, z]) => game.world.command({ type: 'cast', slot: s, x, z })", [s, n[0], n[1]])
            for k in (1, 2, 3) if '--errors' not in A else (): w.wait_for_timeout(130); w.screenshot(path=str(OUT / f'{SPEC}_{s}_{k}.jpg'), type='jpeg', quality=88); k == 1 and a.screenshot(path=str(OUT / f'{SPEC}_{s}_own.jpg'), type='jpeg', quality=88)
            w.wait_for_timeout(1500); print(s, a.evaluate("(s) => (game.world.kit[s] || {}).name", s), '| the friend was sent:', sorted(collections.Counter(w.evaluate('() => window.__sigs')).items()), flush=True)
        print('connections shut', [pg.evaluate('() => window.__shut') for pg in P]); b.close()
finally: srv.kill(); web.kill(); SLOG.close()
print('errors', errs[:2], [l for l in (OUT / 'server.log').read_text().split('\n') if re.search(r'Error|undefined|NaN', l)][:4])
