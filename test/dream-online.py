# (2.94.0) A dream from the server world and back: left half way, and dreamed to the end. Starts its own local server.  python3 test/dream-online.py [out]
import json, os, pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright
REPO = pathlib.Path(__file__).resolve().parent.parent; OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/dream-online'); OUT.mkdir(parents=True, exist_ok=True); D = '/tmp/dream-online-data'; subprocess.run(['rm', '-rf', D]); A = sys.argv; fails = []
def bad(i, kind, what, pg=None): check(kind, False, what)
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''), flush=True)
    if not ok: fails.append(name)
TOK = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"""
import {{ AccountStore }} from '{REPO}/game-server/accounts.mjs'; import {{ realmHero }} from '{REPO}/src/sim/realmhero.js';
const st = new AccountStore('{D}'), out = [];
['warrior'].forEach((c, i) => {{ const a = st.signIn('google', 'g-dream' + i, 'Dreamer' + i), h = realmHero({{ cls: c, spec: 'berserker', level: 60, seed: 7 + i }}); h.name = ['Mona', 'Kiki'][i]; st.putChar(a.id, c, h); st.claimName(a.id, c, h.name); st.setWallet(a.id, {{ ...(st.accounts[a.id].wallet || {{}}), gold: 5000000 }}); out.push(st.newSession(a.id)); }});
st.flush(); console.log(JSON.stringify(out)); process.exit(0);"""], capture_output=True, text=True, check=True).stdout.strip().split('\n')[-1])
env = dict(os.environ, AFTERWISH_PASSCODE='stun', PORT='8795', GOOGLE_CLIENT_ID='test-client.apps.googleusercontent.com', DATA_DIR=D, PLAYTEST='off', FEEDBACK_FILES='off', CHANNELS='2'); SLOG = open(OUT / 'server.log', 'w')
srv = subprocess.Popen(['node', 'game-server/server.mjs'], cwd=str(REPO), env=env, stdout=SLOG, stderr=SLOG)
web = subprocess.Popen(['python3', '-m', 'http.server', '8796', '--directory', str(REPO / 'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)
URL = 'http://localhost:8796/index.html?server=ws://127.0.0.1:8795'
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
STATE = "() => { const d = document.getElementById('dream'), m = document.getElementById('moment'); return { on: document.body.classList.contains('dreaming'), dark: d.classList.contains('dark'), goal: (d.querySelector('.dr-goal') || {}).innerText || '', up: !!d.querySelector('[data-up]'), scene: document.body.classList.contains('in-scene'), line: m.classList.contains('on') ? m.innerText : '', mode: game.mode }; }"
ACT = """() => { const w = game.world, p = w.player, d = document.getElementById('dream'), g = d.querySelector('.dr-goal'), txt = g ? g.innerText : ''; if (/step back/i.test(txt)) { w.command({ type: 'stop' }); return; } const foes = w.enemies.filter((e) => !e.dead && !e.gone).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), e = foes[0];
      if (/argue/.test(txt) && Math.hypot(p.x - 1, p.z) > 5) return w.command({ type: 'move', x: 1, z: 0 }); if (e) { if (Math.hypot(e.x - p.x, e.z - p.z) > 3.2) w.command({ type: 'move', x: e.x, z: e.z }); w.command({ type: 'cast', slot: p.cd.w > 0 ? 'q' : 'w', x: e.x, z: e.z }); } else if (/ring/.test(txt)) w.command({ type: 'move', x: 9, z: -4 }); }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader']); pg = b.new_context(viewport={'width': 1100, 'height': 700}).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); J = pg.evaluate
    pg.add_init_script("localStorage.getItem('stunned-arena-settings-v1') || localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true, openingSeen:true, tips:false, tutorialsOff:true, wrenCall:false}))")
    pg.add_init_script("localStorage.setItem('stunned-online-v1', " + json.dumps(json.dumps({'http://127.0.0.1:8795': TOK[0]})) + ")")
    HOME = "() => game.net && game.net.server && game.mode === 'play' && !game.world.practice && !game.scene.state().load && !document.body.classList.contains('dreaming') && game.world.player.level >= 60"
    ME = "() => { const p = game.world.player; return { cls: game.world.cls, spec: p.spec, lv: p.level, gold: p.gold, exp: p.xp, bag: (p.bag || []).length, worn: Object.keys(p.equipped || {}).filter((k) => p.equipped[k]).length, map: game.world.map.id, dreams: p.dreams || {} }; }"
    def lie_down():
        J("() => { for (const t of document.querySelectorAll('#tutor .tu-skip')) t.click(); }"); pg.keyboard.press('Escape') if J("() => game.mode") != 'play' else None; pg.keyboard.press('j'); pg.wait_for_timeout(1200); pg.click('#jt-story'); pg.wait_for_timeout(500); pg.click('#journal-dream [data-dream]')
        pg.wait_for_function("() => document.body.classList.contains('dreaming') && /Kingbreaker/.test(document.getElementById('dream').innerText)", timeout=120000)
    try:
        come_in(pg, 0, True); pg.wait_for_function(HOME, timeout=120000); pg.wait_for_timeout(5000); w0 = J(ME); print('  ', w0); lie_down(); check('the dream has begun, away from the server', J("() => !game.net && !!game.world.practice"))
        pg.wait_for_timeout(2500); pg.click('#dream .dr-leave'); pg.wait_for_function(HOME, timeout=120000); pg.wait_for_timeout(5000); w1 = J(ME); check('woken half way: the same hero, nothing marked or paid', {**w1, 'exp': 0} == {**w0, 'exp': 0}, w1)
        lie_down(); up = False
        for i in range(1500):
            s = J(STATE)
            if s['up'] or not s['on']: up = s['up']; break
            if s['dark']: pg.mouse.click(500, 600); pg.wait_for_timeout(400)
            elif s['scene']: pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            elif s['goal']: J(ACT); pg.wait_for_timeout(300)
            else: pg.wait_for_timeout(200)
        check('dreamed to the end, every scene skipped with Esc', up, i)
        if up: pg.click('#dream [data-up]')
        pg.wait_for_function(HOME, timeout=120000); pg.wait_for_timeout(8000); w2 = J(ME); pg.screenshot(path=str(OUT / 'awake.png'))
        check('the server has it, and has paid', w2['dreams'].get('berserker1') == 1 and w2['gold'] > w1['gold'] and w2['worn'] == w0['worn'] and w2['bag'] == w0['bag'] and w2['lv'] >= w0['lv'], w2)
        pg.reload(); pg.wait_for_timeout(2000); come_in(pg, 0); pg.wait_for_function(HOME, timeout=120000); pg.wait_for_timeout(4000); w3 = J(ME); check('and still has it when the page is loaded again', w3['dreams'].get('berserker1') == 1 and w3['gold'] >= w2['gold'], w3)
    except Exception as e: check('it runs through', False, str(e)[:400]); pg.screenshot(path=str(OUT / 'stuck.png'))
    check('no page errors', not errs, errs[:3]); b.close()
srv.terminate(); web.terminate(); print(f'dream online: {len(fails)} failed'); sys.exit(1 if fails else 0)
