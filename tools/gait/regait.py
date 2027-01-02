# (2.126.1) Makes the walk (gait.js) again for every body whose own has been through the stairs (tools/models/unstep.mjs), or is missing: heights and styles from the game's own table.
#   python3 tools/gait/regait.py <out dir> f_pol.glb f_bess.glb ...      then  swap-walk.mjs in.glb <out>/f_pol.json out.glb
import sys, json, pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); FILES = sys.argv[2:]
PAGE = '''<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/examples/jsm/":"/three/examples/jsm/"}}</script><script type="module">import '/tools/gait/gait.js'; import { RIGGED } from '/src/render/rigged.js';
window.table = () => { const o = {}; for (const k of Object.keys(RIGGED)) { let r; try { r = RIGGED[k]; } catch { continue; } if (!r || !r.url) continue; const f = r.url.split('/').pop(); (o[f] || (o[f] = [])).push([k, r.height || 2, r.gender || null, r.walk || null, r.walkRef || null]); } return o; }; window.ready = true;</script>'''
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path
    if p == '/': return route.fulfill(body=PAGE, content_type='text/html')
    f = ROOT / 'node_modules' / p.lstrip('/') if p.startswith('/three/') else ROOT / p.lstrip('/') if p.startswith(('/src/', '/tools/')) else ROOT / 'assets' / p.lstrip('/')
    if not f.exists(): return route.fulfill(status=404, body='')
    route.fulfill(path=str(f), content_type='text/javascript' if f.suffix == '.js' else mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
import os
RUN = float(os.environ.get('RUN', 0)) # (2.126.2) RUN=6: a run at 6 m a second instead (gait_Run)
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.route('http://p.local/**', handle); pg.goto('http://p.local/'); pg.wait_for_function('() => window.ready', timeout=60000); pg.evaluate('([r, w]) => { window.RUNNER = r; window.WALKER = w; }', [json.load(open(ROOT / 'tools/gait' / f)) for f in ('runner.json', 'walker.json')]); T = pg.evaluate('() => table()')
    FEM = {'n_swordsaint_f.glb', 'r_wayfarer_corsair.glb', 'r_wayfarer_grovekeeper.glb', 'r_scholar_f.glb', 'r_traveller_archer.glb', 'r_traveller_mage.glb'} # (people of the towns: not in the heroes' table)
    for f in FILES:
        rows = T.get(f, []); h = rows[0][1] if rows else 2.0; g = next((r[2] for r in rows if r[2]), None)
        try: r = pg.evaluate("([u, s, h, v]) => window.gait('/models/' + u, s, h, v, v > 3 ? 60 : 30, {})", [f, (g or ('f' if f in FEM else 'm')) + ('r' if RUN else ''), h, RUN or 1.8]); json.dump({'gait_Run' if RUN else 'gait_Walk': r['clip']}, open(OUT / (f[:-4] + '.json'), 'w')); print(f, g, h, [x[0] for x in rows][:3], rows[0][3:] if rows else '', str(r['info'])[:120])
        except Exception as e: print('FAILED', f, g, h, [x[0] for x in rows][:3], str(e)[:160])
    if errs: print(errs[:3])
    b.close()
