# (2.78.2) Two with no patience, online: a server of our own, two players who come in as anybody does, are put in one party, and then press and click at random, change map, trade, leave, and come back (the page
# loaded again in the middle of anything). What must stay true: no error on either page or in the server, the server up, a hero with sound numbers, the way back in open, and what was owned a moment before a reload
# still owned after it (gold, level, the pieces worn and in the bag, less what they had just used).
#   python3 tools/playtest/monkey_online.py [dist] [out] [--seed 1] [--level 40] [--minutes 12 (real)]
import json, os, pathlib, random, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
A = sys.argv; opt = lambda n, d: A[A.index(n) + 1] if n in A else d
REPO = pathlib.Path(__file__).resolve().parents[2]; pos = [x for i, x in enumerate(A[1:], 1) if x[:2] != '--' and A[i - 1][:2] != '--']; DIST = pathlib.Path(pos[0] if pos else REPO / 'dist').resolve(); OUT = pathlib.Path(pos[1] if len(pos) > 1 else '/tmp/monkey_online'); OUT.mkdir(parents=True, exist_ok=True)
R = random.Random(int(opt('--seed', '1'))); MIN = float(opt('--minutes', '12')); T0 = time.time(); told = set(); n = 0; past = [[], []]; log = []
def say(*x): s = ' '.join(str(v) for v in x); log.append(s); print(s, flush=True)
SLOG = open(OUT / 'server.log', 'w'); D = '/tmp/monkey-online-data'; subprocess.run(['rm', '-rf', D]); LEVEL = int(opt('--level', '40')); CLS = ['warrior', 'mage']
# two accounts with a hero each, made in the store before the server starts (Google cannot be reached from a test), each with a session of its own
TOK = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"""
import {{ AccountStore }} from '{REPO}/game-server/accounts.mjs'; import {{ realmHero }} from '{REPO}/src/sim/realmhero.js';
const st = new AccountStore('{D}'), out = [];
['warrior', 'mage'].forEach((c, i) => {{ const a = st.signIn('google', 'g-monkey' + i, 'Monkey' + i), h = realmHero({{ cls: c, level: {LEVEL} + 7 * i, seed: 7 + i }}); h.name = ['Mona', 'Kiki'][i]; st.putChar(a.id, c, h); st.claimName(a.id, c, h.name); st.setWallet(a.id, {{ ...(st.accounts[a.id].wallet || {{}}), gold: 5000000 }}); out.push(st.newSession(a.id)); }});
st.flush(); console.log(JSON.stringify(out)); process.exit(0);"""], capture_output=True, text=True, check=True).stdout.strip().split('\n')[-1])
env = dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8797', GOOGLE_CLIENT_ID='test-client.apps.googleusercontent.com', DATA_DIR=D, PLAYTEST='off', FEEDBACK_FILES='off', CHANNELS='2')
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(REPO), env=env, stdout=SLOG, stderr=SLOG)
web = subprocess.Popen(['python3', '-m', 'http.server', '8798', '--directory', str(DIST)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)
URL = 'http://localhost:8798/index.html?server=ws://127.0.0.1:8797'
BUTTON = """(r) => { const v = [...document.querySelectorAll('button, [role=tab], [role=button], summary, label')].filter((e) => { if (e.disabled || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; const q = e.getBoundingClientRect(); return q.width > 4 && q.x + q.width / 2 > 0 && q.x + q.width / 2 < innerWidth && q.y + q.height / 2 > 0 && q.y + q.height / 2 < innerHeight && !/download|discord|steam|google|export|import|report|send|full ?screen|record|clip|reload|install|upload|privacy|terms|log ?out|start menu|title screen|delete|character select|channel/i.test(e.textContent + e.title); });
  if (!v.length) return null; const e = v[Math.floor(r * v.length)], q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, (e.id || '') + ' ' + e.textContent.trim().slice(0, 26)]; }"""
WHO = "() => { const p = game.world && game.world.player; return !p ? null : { mode: game.mode, lv: p.level, gold: p.gold, x: p.x, hp: p.hp, map: game.world.map && game.world.map.id, dead: !!p.dead, ids: [...(p.bag || []), ...Object.values(p.equipped || {})].filter((i) => i && i.id).map((i) => i.id), items: [...(p.bag || []), ...Object.values(p.equipped || {})].filter(Boolean).length, on: !!(game.net && game.net.server), load: !!game.scene.state().load, words: ((document.body.innerText.match(/.{0,40}\\b(undefined|NaN)\\b.{0,40}/) || [''])[0]) }; }"
KEYS = list('qwerasdfgzxcvtlhjmkoipby123') + ['Tab', 'Escape', 'Escape', 'Space', 'Enter', 'Shift+U', 'Shift+X', 'F']
def bad(i, kind, what, pg=None):
    global n
    k = kind + re.sub(r'[0-9]+', '#', str(what))[:90]
    if k in told: return
    told.add(k); n += 1; f = f'{n:03d}_{kind.lower().replace(" ", "_")}.jpg'
    try: pg and pg.screenshot(path=str(OUT / f), type='jpeg', quality=60, timeout=60000)
    except Exception: f = '-'
    say(f'[{round(time.time() - T0)}s] player {i} **{kind}**', what, '| led by:', ' '.join(past[i][-18:]), f)
def come_in(pg, i, first=False):
    pg.goto(URL); pg.wait_for_function('() => window.game && game.mode', timeout=120000); pg.wait_for_timeout(1200)
    for _ in range(80): # whatever the way in shows next, pressed as anybody would
        m = pg.evaluate('() => game.mode'); print(i, m, pg.evaluate("() => Object.keys(localStorage).join(' ')"), flush=True) if '--say' in A else 0
        if m == 'play' and pg.evaluate('() => !!(game.net && game.net.server)'): return True
        try:
            if m == 'title': pg.fill('#login-pass', 'stun') if pg.is_visible('#login-pass') else None; pg.click('#btn-login', timeout=3000)
            elif m == 'worlds': pg.click('#world-list .wl-world', timeout=3000)
            elif m == 'charmake': pg.evaluate('() => game.quickMake()')
            elif m == 'chars': pg.click('#chars .ch-start', timeout=3000)
            elif m == 'channels': pg.click('#channel-list .cn-ch', timeout=3000); pg.wait_for_timeout(300); pg.click('#btn-channel-go', timeout=3000)
        except Exception: pass
        pg.wait_for_timeout(700)
    bad(i, 'CANNOT COME IN', pg.evaluate("() => [game.mode, (document.querySelector('.screen:not(.hidden)') || document.body).innerText.slice(0, 200)]"), pg); return False
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']); P = []
    for i in (0, 1):
        pg = b.new_context(viewport={'width': 900, 'height': 560}).new_page()
        pg.on('pageerror', lambda e, i=i: bad(i, 'ERROR', str(e)[:300])); pg.on('dialog', lambda d: d.accept())
        pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', " + json.dumps(json.dumps({'graphics': 'lowest', 'volume': 0, 'muted': True, 'cls': ['warrior', 'mage'][i], 'viewSouthTold': True, 'sizesTold': True, 'openingSeen': True})) + ")")
        pg.add_init_script("localStorage.setItem('stunned-online-v1', " + json.dumps(json.dumps({'http://127.0.0.1:8797': TOK[i]})) + ")")
        pg.add_init_script('window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 140); window.cancelAnimationFrame = clearTimeout;') # (a slow computer: two pages drawn without a graphics card would leave no time to play)
        P.append(pg); come_in(pg, i, True)
    say('both in', [p.evaluate(WHO) for p in P]); rounds = again = 0
    while time.time() - T0 < MIN * 60:
        rounds += 1
        for i, pg in enumerate(P):
            for _ in range(R.randint(3, 9)):
                k = R.random()
                try:
                    if k < 0.5: key = R.choice(KEYS); past[i].append(key); pg.keyboard.press(key)
                    elif k < 0.75:
                        t = pg.evaluate(BUTTON, R.random())
                        if t and pg.evaluate('() => game.mode') != 'pause': past[i].append('[' + t[2].strip() + ']'); pg.mouse.click(t[0], t[1])
                    elif k < 0.8: past[i].append('Go'); pg.evaluate("() => { const b = [...document.querySelectorAll('.qt-go')].find((e) => e.checkVisibility()); if (b) b.click(); }")
                    elif k < 0.82: # out on the roads: to where the other one is as often as not, and a while to walk about there
                        to = (P[1 - i].evaluate('() => game.world.map && game.world.map.id') if R.random() < 0.5 else None) or R.choice(['greenwood', 'thistledown', 'fen', 'hearthstead', 'town']); past[i].append('to ' + to); pg.evaluate("(to) => game.world.command({ type: 'travel', to })", to); pg.wait_for_timeout(2500)
                    elif k < 0.97: x, y = R.randint(5, 895), R.randint(5, 555); bt = 'right' if R.random() < 0.7 else 'left'; past[i].append(f'{bt[0]}({x},{y})'); pg.mouse.click(x, y, button=bt)
                    else: past[i].append('party'); pg.evaluate("() => { const b = document.querySelector('[data-act=\"partyAccept\"], [data-act=\"partyInvite\"]'); if (b) b.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'o', bubbles: true })); }")
                except Exception as e: past[i].append('!' + str(e)[:30])
                pg.wait_for_timeout(R.choice([60, 150, 400]))
            try: s = pg.evaluate(WHO)
            except Exception as e: bad(i, 'PAGE GONE', str(e)[:120]); s = None
            if s:
                if s['words']: bad(i, 'WORDS', s['words'], pg)
                if any(not isinstance(s[k], (int, float)) for k in ('gold', 'x', 'hp', 'lv')) or s['gold'] < 0: bad(i, 'NUMBERS', s, pg)
                if s['mode'] in ('title', 'chars', 'worlds', 'charmake', 'channels') or not s['on']: past[i].append('(in again)'); come_in(pg, i)
            if R.random() < 0.06 and s and s['on']: # away in the middle of it, and back
                pg.wait_for_timeout(2500); s = pg.evaluate(WHO); past[i].append('RELOAD'); again += 1; ok_ = come_in(pg, i); pg.wait_for_timeout(2500); s2 = pg.evaluate(WHO)
                if ok_ and s and s2 and (s2['lv'] < s['lv'] or s2['gold'] < s['gold'] - 5 or len(set(s['ids']) - set(s2['ids'])) > 1): bad(i, 'LOST ON THE WAY', [s, s2], pg)
        a, c = (p.evaluate(WHO) for p in P)
        if a and c and set(a['ids']) & set(c['ids']): # the same piece in two hands (looked at twice: one may be on its way over)
            P[0].wait_for_timeout(2500); a, c = (p.evaluate(WHO) for p in P); two = set(a['ids']) & set(c['ids'])
            if two: bad(0, 'ONE PIECE TWICE', list(two)[:4], P[0])
        if srv.poll() is not None: bad(0, 'SERVER DOWN', srv.returncode); break
        if rounds % 10 == 0: say(f'[{round(time.time() - T0)}s] round', rounds, 'reloads', again, [p.evaluate(WHO) and {k: v for k, v in p.evaluate(WHO).items() if k in ('mode', 'map', 'lv', 'gold', 'items')} for p in P])
    b.close()
web.kill(); srv.kill(); SLOG.close(); t = (OUT / 'server.log').read_text(); E = [l for l in t.split('\n') if re.search(r'Error|error:|undefined|NaN', l)][:8]
if E: say('**SERVER LOG**', *E)
c = sum('**' in x for x in log); print(c, 'bad'); sys.exit(1 if c else 0)
