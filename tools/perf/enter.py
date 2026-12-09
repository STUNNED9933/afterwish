import pathlib, urllib.parse, mimetypes, json, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path('/home/claude/afterwish/dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
errs = []
A, B = (sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else ('greenwood', 'fen')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'medium', volume:0, muted:true, cls:'archer', viewSouthTold:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("() => game.startExplore(true)"); pg.wait_for_timeout(4000)
    pg.evaluate("(A) => { const w = game.world; for (let i = 0; i < 4000 && w.player.level < 40; i++) w.gainExp(5000); w.goMap(A, 'town'); }", A); pg.wait_for_timeout(25000)
    probe = """async (B) => {
      const R = game.renderer, gl = R.renderer, w = game.world, p = w.player, boot = document.getElementById('boot');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const snap = () => ({ progs: (gl.info.programs || []).length, geo: gl.info.memory.geometries, tex: gl.info.memory.textures });
      const keys = () => new Set((gl.info.programs || []).map((q) => q.cacheKey));
      const log = []; let frames = [], last = performance.now(), run = true, lifted = 0, prev = null, k0 = null;
      // count texture uploads and buffer creations the browser is asked for
      const G = gl.getContext(); let texUp = 0, bufUp = 0, compiles = 0;
      for (const fn of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'compressedTexImage2D', 'texImage3D']) { const o = G[fn].bind(G); G[fn] = (...a) => { texUp++; return o(...a); }; }
      { const o = G.bufferData.bind(G); G.bufferData = (...a) => { bufUp++; return o(...a); }; }
      const srcs = new Map(), seen = [];
      { const o = G.shaderSource.bind(G); G.shaderSource = (sh, src) => { srcs.set(sh, src); return o(sh, src); }; }
      { const o = G.compileShader.bind(G); G.compileShader = (sh) => { compiles++; const src = srcs.get(sh) || ''; const flags = ['AW_ANCHOR', 'uRim', 'USE_SKINNING', 'USE_INSTANCING', 'USE_MAP', 'USE_ALPHATEST', 'USE_COLOR', 'USE_FOG', 'USE_SHADOWMAP', 'DEPTH_PACKING', 'USE_MORPHTARGETS', 'USE_ENVMAP', 'USE_NORMALMAP', 'USE_EMISSIVEMAP', 'FLAT_SHADED', 'USE_POINTS_UV', 'USE_SIZEATTENUATION', 'USE_ALPHAMAP', 'DOUBLE_SIDED', 'PREMULTIPLIED_ALPHA', 'USE_TRANSMISSION', 'TONE_MAPPING'].filter((f) => new RegExp('#define ' + f + '\\b').test(src) || (f === 'uRim' && src.includes('uniform vec3 uRim')));
          const nm = (src.match(/#define SHADER_NAME (\w+)/) || [])[1] || '?'; const isV = src.includes('gl_Position'); if (lifted) seen.push({ at: Math.round(performance.now() - lifted), nm, v: isV ? 'vert' : 'frag', len: src.length, flags: flags.join(','), uni: (src.match(/uniform \\w+ (u\\w+|\\w+);/g) || []).map((x) => x.split(' ')[2].replace(';', '')).filter((x) => !/^(modelMatrix|modelViewMatrix|projectionMatrix|viewMatrix|normalMatrix|cameraPosition|isOrthographic|toneMappingExposure)$/.test(x)).slice(0, 14).join(',') }); return o(sh); }; }
      const tick = () => { const n = performance.now(), dt = n - last; last = n; const open = !boot.classList.contains('gone');
        if (!open && !lifted) { lifted = n; prev = snap(); k0 = keys(); texUp = bufUp = compiles = 0; frames = []; }
        if (lifted) { frames.push(dt); const s = snap();
          if (texUp || bufUp || compiles || s.progs !== prev.progs) { log.push({ at: Math.round(n - lifted), ms: Math.round(dt), texUp, bufUp, compiles, dProgs: s.progs - prev.progs, dGeo: s.geo - prev.geo, dTex: s.tex - prev.tex }); texUp = bufUp = compiles = 0; prev = s; } }
        if (run) requestAnimationFrame(tick); };
      w.goMap(B, w.map.id); await wait(300);
      requestAnimationFrame(tick);
      for (let i = 0; i < 240 && !lifted; i++) await wait(500);
      await wait(6000);
      // walk about: bring the rest of the map into view, and fight what is near
      for (let i = 0; i < 10; i++) { const e = w.enemies.filter((q) => !q.dead && q.state !== 'spawn').sort((a, b2) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b2.x - p.x, b2.z - p.z))[i % 3]; if (e) { p.x = p.px = e.x - 3; p.z = p.pz = e.z; w.command({ type: 'attack', id: e.id }); w.command({ type: 'cast', slot: ['q', 'w', 'e'][i % 3], x: e.x, z: e.z }); } await wait(2500); }
      run = false; const sorted = frames.slice().sort((a, b2) => a - b2);
      return { map: w.map.id, median: Math.round(sorted[sorted.length >> 1]), worst: sorted.slice(-5).map(Math.round), n: frames.length, newProgs: (gl.info.programs || []).filter((q) => !k0.has(q.cacheKey)).map((q) => q.name), log: [], seen }; }"""
    r = pg.evaluate(probe, B)
    print(json.dumps({k: v for k, v in r.items() if k not in ('log', 'seen')}))
    for l in r['seen']: print(l)
    for l in r['log']: print(l)
    b.close()
print('errors', errs[:3])
