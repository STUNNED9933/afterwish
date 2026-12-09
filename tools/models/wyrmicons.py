# (1.71.3) The Roost's wyrm icons (tools/models/wyrmicons.html), from the portraits script. (1.7) Talk-panel portraits: renders each person's model (head and shoulders, three-quarter, warm key and cool rim)
# to assets/portraits/<id>.webp.  python3 tools/models/portraits.py '[["rowan","l_rowan",{"dist":0.95}], ...]'
import sys, json, base64, pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path('/home/claude/afterwish')
OUT = ROOT / 'assets/icons'; OUT.mkdir(parents=True, exist_ok=True)
JOBS = json.loads(sys.argv[1])
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path
    if p == '/' or p == '/page.html': return route.fulfill(path='' + str(ROOT / 'tools/models/wyrmicons.html') + '', content_type='text/html')
    if p.startswith('/three/'): f = ROOT / 'node_modules' / p.lstrip('/')
    else: f = ROOT / 'assets' / p.lstrip('/')
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 400, 'height': 400}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    pg.route('http://p.local/**', handle)
    pg.goto('http://p.local/page.html'); pg.wait_for_function('() => window.ready', timeout=20000)
    for id, model, opts in JOBS:
        data = pg.evaluate('([u, o]) => window.shoot(u, o)', [f'/models/{model}.glb', opts])
        png = OUT / f'{id}.png'; png.write_bytes(base64.b64decode(data.split(',')[1]))
        from PIL import Image; Image.open(png).save(OUT / f'{id}.webp', 'WEBP', quality=86, method=6); png.unlink(); print('ok', id)
    print('errors', errs[:4]); b.close()
