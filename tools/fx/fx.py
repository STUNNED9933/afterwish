"""An effects sheet: every skill of one path, cast at a held crowd, photographed at set moments after the cast.
  python3 -I fx.py <cls> <spec> <out-dir> [slots,comma] [map]
Writes <out-dir>/<spec>-<slot>.jpg (a strip, one picture per moment) and <out-dir>/<spec>.jpg (all strips)."""
import sys, json, base64, pathlib, urllib.parse, mimetypes, time, os, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
CLS, SPEC, OUT = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3]); OUT.mkdir(parents=True, exist_ok=True)
ONLY = [s for s in (sys.argv[4] if len(sys.argv) > 4 else '').split(',') if s]
MAP = sys.argv[5] if len(sys.argv) > 5 else 'glade'
ROOT = pathlib.Path(os.environ.get("FX_DIST", str(pathlib.Path(__file__).resolve().parents[2] / "dist")))
W, H, FPS = int(os.environ.get('FX_W', 960)), int(os.environ.get('FX_H', 540)), 30
AT = [float(x) for x in os.environ.get('FX_AT', '0.25,0.55,0.85,1.2,1.7').split(',')]
ZOOM = float(os.environ.get('FX_ZOOM', 1.0))
def handle(route):
    p = urllib.parse.unquote(urllib.parse.urlparse(route.request.url).path).lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
SETTINGS = dict(autoPotAsked=True, graphics='high', volume=0, muted=True, viewSouthTold=True, sizesTold=True, openingSeen=True, lessons=False,
                tutSeen=['anvil','kin','links','sigils','hyper','cubes','flames','brush','bossing','gauntlet','kindled','lunge','jobadv','neighbours','realm','quests','stats','gear','skills','autopot','combo','fishing','expedition','cashshop','spirit'])
CSS = ("#realm-bar,#realm-note,#gpu-warn,#hint,#quest-track,#guide-switch,#hud-buttons,#purse,#minimap,#boss-meter,#feed,#room-badge,#wave-box,#event-box,#playtest-pill,#btn-feedback,#gear-toast,#prompt,"
       "#hidden-chip,#miracles,#might-tag,#kin-chip,#sp-note,.bar.xp,#banner,#boss-clock,#ko-recap,#augment-list,#tut-bosshold,#g-hud,"
       "#hud,#boss-box,.ebar,#ring-bank,#rift-home,#flashback-tag,#trove-prompt,.trove-btn,#cine,#opening,#chat-log,#shoulder-ui,.plabel{display:none!important} *,*::before,*::after{transition:none!important}")
# the crowd held where the skill will land: ten of the nearest, in front of the hero, too tough to die, standing still
STAGE = """() => { const w = game.world, p = w.player;
  if (!window.__home) { window.__home = { x: p.x, z: p.z }; for (const g of (w.map && w.map.portals) || []) g.r = 0; }
  p.x = __home.x; p.z = __home.z; p.moveTo = null; p.path = null; p.vx = 0; p.vz = 0;
  const al = w.enemies.filter((e) => !e.dead && !e.friendly && !(e.def && e.def.boss)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 10);
  const spots = [[4,0],[5.5,1.6],[5.5,-1.6],[7,0],[6.8,3],[6.8,-3],[8.4,1.5],[8.4,-1.5],[3.6,2.4],[3.6,-2.4]];
  al.forEach((e, i) => { e.x = p.x + spots[i][0]; e.z = p.z + spots[i][1]; e.maxHp = 1e13; e.hp = 1e13; e.dmgMult = 0; e.state = 'idle'; e.t = 0; e.speed = 0; if (e.def) e.moveSpeed = 0; });
  p.hp = p.stats.maxHp; for (const k in p.cd) p.cd[k] = 0; p.facing = 0; window.__crowd = al.map((e) => e.id); return al.length; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--enable-begin-frame-control', '--run-all-compositor-stages-before-draw'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1); pg = ctx.new_page()
    pg.on('pageerror', lambda e: print('PAGEERR', str(e)[:200], flush=True))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', %s);" % json.dumps(json.dumps(SETTINGS)))
    pg.add_init_script('try { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = undefined; window.webkitAudioContext = undefined; } catch (e) {}')
    pg.add_init_script("(() => { const base = 1000 / %d; let id = 0; const live = new Map(); window.requestAnimationFrame = (cb) => { const k = ++id; live.set(k, setTimeout(() => { live.delete(k); cb(performance.now()); }, window.__dt || base)); return k; }; window.cancelAnimationFrame = (k) => { clearTimeout(live.get(k)); live.delete(k); }; })();" % FPS)
    pg.goto('http://g.local/index.html', wait_until='domcontentloaded', timeout=180000)
    pg.wait_for_function("() => window.game && typeof game.realmMake === 'function'", timeout=240000, polling=250)
    pg.wait_for_timeout(8000)
    pg.evaluate("([p, at]) => game.realmMake(p, at)", [{'cls': CLS, 'spec': SPEC, 'level': 200, 'gear': 'fit', 'story': True}, {'map': MAP}])
    pg.wait_for_function("() => window.game && game.world && game.world.player && !game.scene.state().load && game.mode === 'play'", timeout=240000, polling=250)
    pg.wait_for_timeout(4000)
    pg.wait_for_function("() => { const b = document.getElementById('boot'); return !b || b.classList.contains('hidden') || getComputedStyle(b).display === 'none' || getComputedStyle(b).opacity === '0'; }", timeout=240000, polling=250)
    pg.wait_for_function("() => ![...document.querySelectorAll('body > *')].some((e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.5 && r.width > innerWidth * 0.9 && r.height > innerHeight * 0.9 && /Afterwish|AFTERWISH/.test(e.textContent || '') && e.id !== 'game' && e.tagName !== 'CANVAS'; })", timeout=240000, polling=500)
    pg.add_style_tag(content=CSS)
    pg.evaluate("(z) => { game.renderer.zoom = z; game.world.command({ type: 'realm', do: 'cd', n: 0 }); }", ZOOM)
    slots = pg.evaluate("() => { const w = game.world; return Object.keys(w.kit).filter((k) => w.kit[k] && (w.kit[k].unlock || 1) <= w.player.level).map((k) => [k, w.kit[k].name || k]); }")
    print('slots', slots, flush=True)
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Emulation.setVirtualTimePolicy', {'policy': 'pause'})
    step = 1000.0 / FPS
    def advance(ms):
        done = {'v': False}
        cdp.once('Emulation.virtualTimeBudgetExpired', lambda _: done.__setitem__('v', True))
        cdp.send('Emulation.setVirtualTimePolicy', {'policy': 'advance', 'budget': ms}); tw = time.time()
        while not done['v'] and time.time() - tw < 90:
            cdp.send('Runtime.evaluate', {'expression': '0'})
            if not done['v']: time.sleep(0.004)
    def run(secs):  # play on, a picture every fourth step
        pg.evaluate("() => { window.__dt = 4000 / %d; }" % FPS)
        for k in range(max(1, round(secs * FPS / 4))): advance(4 * step); cdp.send('HeadlessExperimental.beginFrame', {})
        pg.evaluate("() => { window.__dt = 0; }")
    def shot():
        r = cdp.send('HeadlessExperimental.beginFrame', {'screenshot': {'format': 'jpeg', 'quality': 90}})
        if not r.get('screenshotData'): r = cdp.send('HeadlessExperimental.beginFrame', {'screenshot': {'format': 'jpeg', 'quality': 90}})
        return Image.open(io.BytesIO(base64.b64decode(r['screenshotData']))).convert('RGB')
    run(1.0)
    strips = []
    for slot, name in slots:
        if ONLY and slot not in ONLY: continue
        if (slot in ('e', 'dash') or slot.startswith('p')) and not ONLY: continue
        t0 = time.time()
        # wait out whatever is still under way, then set the stage and cast into the middle of the crowd
        for k in range(12):
            if not pg.evaluate("() => !!game.world.player.casting"): break
            run(0.3)
        nst = pg.evaluate(STAGE); run(0.15); pg.evaluate(STAGE)
        pg.evaluate("(s) => { const w = game.world, p = w.player; w.command({ type: 'cast', slot: s, x: p.x + 5.5, z: p.z }); }", slot)
        if os.environ.get('FX_DEBUG'): pg.evaluate("() => { const V = game.renderer.vfx; window.__log = {}; if (!V.__emit) { V.__emit = V.emit.bind(V); V.emit = (o) => { const top = Math.max(o.size || 0.4, o.size1 || 0); if (top >= 1 && (o.frame === 0 || o.frame === 8 || o.frame === 3)) { const key = 'emit f' + (o.frame || 0) + ' size ' + (o.size || 0.4).toFixed(1) + '>' + (o.size1 == null ? '-' : (+o.size1).toFixed(1)) + ' n' + (o.n || 1) + ' life ' + (o.life || 0.5) + ' #' + (o.color || 0).toString(16) + (o.always ? ' always' : ''); __log[key] = (__log[key] || 0) + 1; } return V.__emit(o); }; } for (const k of ['ring', 'disc', 'decal', 'iceSpikes', 'impact', 'arc', 'meteor', 'fan', 'dome']) { if (!V['__' + k]) { V['__' + k] = V[k].bind(V); } V[k] = (o) => { const key = k + ' ' + (k === 'decal' ? o.kind + ' size ' + (+o.size).toFixed(1) : k === 'ring' || k === 'disc' ? 'r1 ' + (+o.r1).toFixed(1) + ' dur ' + (+o.dur || 0).toFixed(2) + ' #' + (o.color && o.color.getHexString ? o.color.getHexString() : (o.color || 0).toString(16)) : 'r ' + (o.radius || o.range || '')); __log[key] = (__log[key] || 0) + 1; return V['__' + k](o); }; } }")
        if os.environ.get('FX_SCENE'): pg.evaluate("() => { const sc = game.renderer.scene; window.__adds = {}; if (!sc.__add) { sc.__add = sc.add.bind(sc); sc.add = (...os) => { for (const o of os) { let key = (o.type || '?'); o.traverse && o.traverse((c) => { if (c.geometry) { const g = c.geometry, m = c.material || {}; key += ' | ' + g.type + (g.parameters ? ' ' + JSON.stringify(g.parameters).slice(0, 70) : '') + ' ' + (m.type || '') + (m.color ? ' #' + m.color.getHexString() : '') + (m.uniforms ? ' u:' + Object.keys(m.uniforms).join(',') : ''); } }); __adds[key] = (__adds[key] || 0) + 1; } return sc.__add(...os); }; } }")
        pics = []; t = 0.0
        for at in AT:
            n = round((at - t) * FPS)
            if n > 1: run((n - 1) / FPS)
            advance(step); t = at
            pics.append(shot())
        if os.environ.get('FX_DUMP'):
            rows = pg.evaluate("() => { const p = game.world.player, out = {}; game.renderer.scene.traverse((o) => { if (!o.isMesh && !o.isPoints) return; let v = o.visible, q = o; while (q) { if (!q.visible) v = false; q = q.parent; } if (!v) return; const m = o.material || {}; if (!m.transparent) return; const w = o.getWorldPosition(new (o.position.constructor)()); if (Math.hypot(w.x - p.x - 5, w.z - p.z) > 12) return; const g = o.geometry || {}; const sc = o.getWorldScale(new (o.position.constructor)()); const key = (g.type || '?') + ' ' + (g.parameters ? JSON.stringify(g.parameters).slice(0, 80) : '') + ' ' + m.type + (m.color ? ' #' + m.color.getHexString() : '') + ' op ' + (m.opacity != null ? (+m.opacity).toFixed(2) : '') + (m.uniforms ? ' u:' + Object.keys(m.uniforms).join(',') : '') + (m.map ? ' map' : '') + ' bl' + m.blending + ' sc ' + sc.x.toFixed(1) + ',' + sc.y.toFixed(1) + ' y ' + w.y.toFixed(1); out[key] = (out[key] || 0) + 1; }); return out; }")
            for k, v in sorted(rows.items(), key=lambda kv: -kv[1])[:40]: print('   see', v, k[:250], flush=True)
        cw, ch = W // 2, H // 2
        strip = Image.new('RGB', (cw * len(pics), ch + 22), (12, 14, 20))
        for i, im in enumerate(pics): strip.paste(im.resize((cw, ch), Image.LANCZOS), (cw * i, 22))
        d = ImageDraw.Draw(strip); d.text((6, 5), f'{SPEC}  {slot}  {name}    at ' + ' '.join(f'{a}s' for a in AT), fill=(240, 220, 160))
        strip.save(OUT / f'{SPEC}-{slot}.jpg', quality=88); strips.append(strip)
        for i, im in enumerate(pics): im.save(OUT / f'{SPEC}-{slot}-{i}.jpg', quality=90)
        if os.environ.get('FX_DEBUG'): print('   drew', json.dumps(pg.evaluate('() => __log'), indent=0).replace('\n', ' '), flush=True)
        if os.environ.get('FX_SCENE'):
            for k, v in sorted(pg.evaluate('() => __adds').items(), key=lambda kv: -kv[1])[:14]: print('   add', v, k[:230], flush=True)
        print(slot, name, 'crowd', nst, f'{time.time() - t0:.0f}s', flush=True)
        run(1.2)
    if strips:
        sheet = Image.new('RGB', (strips[0].width, sum(s.height for s in strips)), (0, 0, 0)); y = 0
        for s in strips: sheet.paste(s, (0, y)); y += s.height
        sheet.save(OUT / f'{SPEC}.jpg', quality=85)
    b.close(); print('done', SPEC)
