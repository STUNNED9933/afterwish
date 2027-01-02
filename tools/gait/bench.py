# (2.126.1) The walking track: each body walks and runs over marked ground at a set speed, and how far its planted foot slides is measured.
#   python3 tools/gait/bench.py <out dir> '[["warrior","f_bess",4.6,{"pic":1}], ...]'      (told: the speed the legs are told, if not the true one; 0 = none)
import os, sys, json, base64, pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); JOBS = json.loads(sys.argv[2])
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path
    f = ROOT / 'tools/gait/bench.html' if p == '/' else ROOT / 'node_modules' / p.lstrip('/') if p.startswith('/three/') else ROOT / p.lstrip('/') if p.startswith('/src/') else ROOT / 'assets' / p.lstrip('/').removeprefix('assets/')
    if os.environ.get('MODELS') and (pathlib.Path(os.environ['MODELS']) / f.name).exists(): f = pathlib.Path(os.environ['MODELS']) / f.name # (other files of the same names, to compare)
    if not f.exists(): return route.fulfill(status=404, body='')
    route.fulfill(path=str(f), content_type='text/javascript' if f.suffix == '.js' else mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_page(viewport={'width': 1700, 'height': 300}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None); pg.route('http://p.local/**', handle); pg.goto('http://p.local/')
    try: pg.wait_for_function('() => window.ready', timeout=60000)
    except Exception as e: print('not ready', errs[:6]); sys.exit(1)
    for i, (cls, look, speed, o) in enumerate(JOBS):
        try: r = pg.evaluate('([c, l, s, o]) => bench(c, l, s, o)', [cls, look, speed, o])
        except Exception as e: print('FAILED', look, str(e)[:120], errs[-3:]); continue
        n = f'{i:02d}_{look}_{speed}'
        if r['img']: (OUT / f'{n}.png').write_bytes(base64.b64decode(r['img'].split(',')[1]))
        print(f"{look:16} {speed:4} m/s  told {o.get('told', speed)!s:5} slide mid {r['mid']:5} worst {r['worst']:5}  planted foot off by {r['planted']:5}  goes back at {r['back']}")
        if r['trace']: print(' | '.join(r['trace']))
    if errs: print('errors', errs[:4])
    b.close()
