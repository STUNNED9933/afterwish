# clipsheet.py '<json [[label, model, clip], ...]>' out.jpg : each row a clip at six moments, seen from the side and a little above
import sys, json, base64, pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
ROOT = pathlib.Path('/home/claude/afterwish'); JOBS = json.loads(sys.argv[1]); OUT = sys.argv[2]
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path
    if p == '/' or p == '/page.html': return route.fulfill(path=str(ROOT / 'tools/models/portraits.html'), content_type='text/html')
    f = ROOT / 'node_modules' / p.lstrip('/') if p.startswith('/three/') else ROOT / 'assets' / p.lstrip('/')
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
rows = []; errs = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 300, 'height': 300}); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('http://p.local/**', handle); pg.goto('http://p.local/page.html'); pg.wait_for_function('() => window.ready', timeout=20000)
    for label, model, clip in JOBS:
        row = Image.new('RGB', (300 * 6, 320), (20, 22, 28))
        for i in range(6):
            try:
                data = pg.evaluate('([u, o]) => window.shoot(u, o)', [f'/models/{model}.glb', {'dist': 2.4, 'up': -0.42, 'clip': clip, 't': 0.02 + i * 0.11, 'face': 1.2}])
                p = pathlib.Path('/tmp/work/_c.png'); p.write_bytes(base64.b64decode(data.split(',')[1]))
                im = Image.new('RGB', (300, 300), (58, 62, 74)); fg = Image.open(p).convert('RGBA').resize((300, 300)); im.paste(fg, (0, 0), fg); row.paste(im, (300 * i, 20))
            except Exception as e: errs.append(label + ' ' + str(e)[:80])
        ImageDraw.Draw(row).text((6, 4), f'{label}  ({model}: {clip})', fill=(255, 255, 255)); rows.append(row)
    b.close()
S = Image.new('RGB', (1800, 320 * len(rows)), (20, 22, 28))
for i, r in enumerate(rows): S.paste(r, (0, 320 * i))
S.save(OUT, quality=85); print('saved', OUT, errs[:3])
