# (1.5.1) The real shapes of Lacuna's buildings, for walking on and into (src/lacuna/shapes-build.js): run in a
# browser with the game's own model loader, written to src/lacuna/footprints.js. Run after `npm run build`, again
# whenever a building model changes:   python3 tools/models/footprints.py
import json, pathlib, subprocess, time, http.server, threading, functools
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
# id: the footprint it is placed in (metres, as the land places it): the town's houses at their usual size, the tower
SHAPES = {i: (5.7 + 0.3, 4.7 + 0.3) for i in ['tavern_yellow', 'home_a_blue', 'church_blue', 'home_b_yellow', 'windmill_yellow', 'home_a_green']}
SHAPES['tower_a_yellow'] = (2.4 * 2 + 0.4, 2.4 * 2 + 0.4)
SHAPES['barracks_red'] = (4.4 * 2 + 0.3, 3.4 * 2 + 0.3)  # the Guild hall

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
handler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
port = srv.server_address[1]
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page()
    pg.goto(f'http://127.0.0.1:{port}/lacuna.html?timescale=1')
    pg.wait_for_function('() => window.land && window.land.__shape', timeout=60000)
    for i, (fw, fd) in SHAPES.items():
        s = pg.evaluate('([i, fw, fd]) => window.land.__shape(i, fw, fd)', [i, fw, fd])
        if not s: print('could not load', i); continue
        out[i] = s
        blocked = sum(1 for ch in __import__('base64').b64decode(s['low']) if ch == 255)
        print(i, s['nx'], 'x', s['nz'], 'cells,', blocked, 'blocked')
    b.close()
srv.shutdown()
body = json.dumps(out, separators=(',', ':'))
(ROOT / 'src/lacuna/footprints.js').write_text(
    '// (1.5.1) The real shapes of Lacuna\'s buildings, worked out from their models by tools/models/footprints.py\n'
    '// (see src/lacuna/shapes-build.js). Generated: do not edit by hand.\n'
    f'export const FOOTPRINTS = {body};\n')
print('wrote src/lacuna/footprints.js', len(body), 'bytes')
