import pathlib, urllib.parse, mimetypes, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path('/home/claude/afterwish/dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'high', volume:0, muted:true, cls:'archer', viewSouthTold:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("() => game.startExplore(true)"); pg.wait_for_timeout(6000)
    pg.evaluate("() => { const w = game.world; for (let i = 0; i < 4000 && w.player.level < 100; i++) w.gainExp(500000); w.player.visited = game.maps.slice(); }")
    out = {}
    for m in ['town', 'greenwood', 'fen', 'ridge', 'keep', 'frost', 'dunes', 'hollow', 'spire', 'maw', 'sanctum', 'verge', 'asterfell']:
        try:
            pg.evaluate("(m) => { game.world.loadMap(m, null); game.renderer.setMap(game.world.map); }", m); pg.wait_for_timeout(2500)
            out[m] = pg.evaluate("""() => { let n = 0, vis = 0; const visUp = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }; game.renderer.scene.traverse((o) => { if (o.isPointLight) { n++; if (visUp(o)) vis++; } }); return [n, vis]; }""")
        except Exception as e: out[m] = str(e)[:80]
    print(json.dumps(out))
    b.close()
