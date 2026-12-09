import pathlib, urllib.parse, mimetypes, json, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path('/home/claude/afterwish/dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
errs = []
MAP = sys.argv[1] if len(sys.argv) > 1 else 'fen'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'medium', volume:0, muted:true, cls:'archer', viewSouthTold:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("() => game.startExplore(true)"); pg.wait_for_timeout(4000)
    pg.evaluate("(A) => { const w = game.world; for (let i = 0; i < 4000 && w.player.level < 40; i++) w.gainExp(5000); w.goMap(A, 'town'); }", MAP); pg.wait_for_timeout(30000)
    probe = """async () => {
      const R = game.renderer, w = game.world, p = w.player; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const wrap = (name) => { const o = R[name].bind(R); const rec = { name, calls: [] }; R[name] = (...a) => { const n0 = R.views ? R.views.size : 0, t0 = performance.now(); const r = o(...a); const dt = performance.now() - t0; rec.calls.push([dt, (R.views ? R.views.size : 0) - n0]); return r; }; return rec; };
      const se = wrap('syncEnemies');
      const stat = (rec) => { const c = rec.calls.map((x) => x[0]).sort((a, b2) => a - b2); const big = rec.calls.filter((x) => x[1] > 0).sort((a, b2) => b2[0] - a[0]).slice(0, 6).map((x) => [+x[0].toFixed(1), x[1]]); return { n: c.length, median: +(c[c.length >> 1] || 0).toFixed(2), max: +(c[c.length - 1] || 0).toFixed(1), withNew: big }; };
      await wait(3000); const calm = stat(se); se.calls.length = 0;
      // a crowd arrives at once: twelve of the map's own enemies, as a Breach or a wave would bring
      const kinds = [...new Set(w.enemies.filter((e) => !e.dead).map((e) => e.type))].slice(0, 4);
      for (let i = 0; i < 12; i++) { const e = w.spawnEnemy(kinds[i % kinds.length]); e.x = e.px = p.x + 4 + (i % 4) * 1.5; e.z = e.pz = p.z - 3 + Math.floor(i / 4) * 2; }
      await wait(4000); const crowd = stat(se); se.calls.length = 0;
      // kill them all at once
      for (const e of w.enemies) if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 14) w.hitEnemy(e, 1e12, { source: 'q' });
      const frames = []; let last = performance.now(), run = true; const tick = () => { const n = performance.now(); frames.push(n - last); last = n; if (run) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      await wait(4000); run = false; const kill = stat(se); const fs = frames.slice().sort((a, b2) => a - b2);
      return { kinds, calm, crowd, kill, frameMedian: Math.round(fs[fs.length >> 1]), frameMax: Math.round(fs[fs.length - 1]) }; }"""
    print(json.dumps(pg.evaluate(probe)))
    b.close()
print('errors', errs[:3])
