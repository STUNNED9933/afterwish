# (1.50) The first kill on a fresh map: shader programs, geometries and textures made in that frame, and the longest frame
# beside the usual one. Run after `npm run build`: python3 tools/perf/first-kill.py (Playwright; a software GPU is slow, so
# read the counts and the difference, not the milliseconds). "newProgs" must be empty: nothing compiles mid-fight.
import pathlib, urllib.parse, mimetypes, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path('/home/claude/afterwish/dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
errs = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'medium', volume:0, muted:true, cls:'mage'}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("() => game.startExplore(true)"); pg.wait_for_timeout(4000)
    pg.evaluate("() => { const w = game.world; for (let i = 0; i < 4000 && w.player.level < 30; i++) w.gainExp(5000); w.goMap('greenwood', 'town'); }"); pg.wait_for_timeout(6000)
    print('mode', pg.evaluate('() => game.mode'))
    probe = """async () => {
      const R = game.renderer, gl = R.renderer, w = game.world, p = w.player;
      const progs = () => (gl.info.programs || []).length; const names = () => (gl.info.programs || []).map((q) => q.name + ':' + q.cacheKey.length).join('|');
      const frames = []; let last = performance.now(), run = true;
      const tick = () => { const n = performance.now(); frames.push(n - last); last = n; if (run) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await wait(4000);
      const n0 = new Set((gl.info.programs || []).map((q) => q.cacheKey));
      const out = { base: Math.max(...frames.slice(5)), p0: progs(), geo0: gl.info.memory.geometries, tex0: gl.info.memory.textures };
      const kill = () => { const e = w.enemies.filter((q) => !q.dead).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (e) { p.x = p.px = e.x - 2; p.z = p.pz = e.z; w.hitEnemy(e, 1e9, { source: 'q' }); } return !!e; };
      frames.length = 0; kill(); await wait(1500);
      await wait(2500); out.first = Math.max(...frames); out.p1 = progs(); out.newProgs = (gl.info.programs || []).filter((q) => !n0.has(q.cacheKey)).map((q) => q.name); out.geo1 = gl.info.memory.geometries; out.tex1 = gl.info.memory.textures;
      frames.length = 0; kill(); await wait(1500);
      out.second = Math.max(...frames); out.p2 = progs();
      frames.length = 0; kill(); await wait(1500);
      out.third = Math.max(...frames); out.p3 = progs(); out.avg = frames.reduce((a, b) => a + b, 0) / frames.length;
      run = false; return out; }"""
    print(json.dumps(pg.evaluate(probe)))
    b.close()
print('errors', errs[:3])
