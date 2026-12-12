# (1.85) Measures every house building's size and wall footprint in a browser (the models are meshopt-packed GLBs), for
# src/sim/housefoot.js's FOOT table. Run after `npm run build`:
#   PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 -I tools/measure-buildings.py
import pathlib, urllib.parse, mimetypes, json, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'dist'
IDS = sorted(set(sys.argv[1:] or """tavern_yellow home_a_blue church_blue home_b_yellow windmill_yellow home_a_green home_a_red home_b_red tavern_red
windmill_red lumbermill_red watermill_blue barracks_red archeryrange_green tower_b_blue market_yellow home_b_blue church_red
tower_a_yellow market_red lumbermill_green blacksmith_red home_a_yellow market_yellow blacksmith_yellow barracks_yellow church_yellow
tower_b_yellow tavern_blue windmill_blue lumbermill_blue market_blue castle_red""".split()))
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 800, 'height': 600}).new_page()
    pg.route('http://g.local/**', handle)
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(3000)
    out = pg.evaluate("async (ids) => { const o = {}; for (const id of ids) o[id] = await game.renderer.measureBuilding(id); return o; }", IDS)
    b.close()
print(json.dumps(out, separators=(',', ':')))
