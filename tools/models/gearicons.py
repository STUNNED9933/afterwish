# (1.71.14) The gear icons (tools/models/gearicons.html): each gear picture rendered from the game's own model, tinted with
# what it is made of, to assets/icons/gear/<key>.webp (128 px, drawn at 192 and shrunk, so its edges are smooth).
#   python3 tools/models/gearicons.py jobs.json      jobs: [["w_warrior_0", "w_sword", {"tint": "#8a5c40", ...}], ...]
import sys, json, base64, pathlib, urllib.parse, mimetypes, io
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
import os
OUT = ROOT / os.environ.get('ICON_OUT', 'assets/icons/gear'); OUT.mkdir(parents=True, exist_ok=True) # (1.74) ICON_OUT=assets/icons/trove for the collections
JOBS = json.loads(pathlib.Path(sys.argv[1]).read_text())
SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 128
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path
    if p in ('/', '/page.html'): return route.fulfill(path=str(ROOT / 'tools/models/gearicons.html'), content_type='text/html')
    f = ROOT / 'node_modules' / p.lstrip('/') if p.startswith('/three/') else pathlib.Path(os.environ.get('ICON_STAGE', '/tmp/fp/stage')) / p[len('/stage/'):] if p.startswith('/stage/') else ROOT / 'assets' / p.lstrip('/') # (1.74) /stage/: the Fantasy kit's props, as fetched
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 400, 'height': 400}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    pg.route('http://p.local/**', handle)
    pg.goto('http://p.local/page.html'); pg.wait_for_function('() => window.ready', timeout=20000)
    for key, model, opts in JOBS:
        data = pg.evaluate('([u, o]) => window.shoot(u, o)', [model if model.startswith('/') else f'/models/{model}.glb', opts])
        im = Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGBA').resize((SIZE, SIZE), Image.LANCZOS)
        im.save(OUT / f'{key}.webp', 'WEBP', quality=88, method=6)
    print('done', len(JOBS), 'errors', errs[:4]); b.close()
