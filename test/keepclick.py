"""(14 Dec 2026) Clicks on the ground walk there, never to a person off behind the camera.

Ko Ko: "when putting many movement commands in wishkeep north side, my cursor turns into the chat icon and my
character runs to old ysolde and other NPC instead of just walking to where was clicked." Walking the keep over the
shoulder from its north side, the settlers are behind the camera: their name tags were hidden but still sat on the
screen (mirrored) and took clicks (hud.labelAt), and their bodies, projected from behind, could too
(renderer.pickInteractable). This walks the north side and clicks all over the screen: no click may pick a person
who is not on the screen near where they are drawn.
Run: python3 -I test/keepclick.py dist
"""
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
ok = fail = 0
def check(cond, what, detail=''):
    global ok, fail
    if cond: ok += 1; print('PASS', what, detail)
    else: fail += 1; print('FAIL', what, detail)
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    f = ROOT / p
    try: route.fulfill(path=str(f), content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
    except Exception:
        try: route.fulfill(status=404, body='')
        except Exception: pass
SCAN = '''() => { const R = game.renderer, w = game.world, out = []; for (let sx = 30; sx < 1280; sx += 50) for (let sy = 30; sy < 720; sy += 50) for (const tight of [false, true]) {
  const o = R.pickInteractable(sx, sy, w, tight); if (!o || o.kind !== 'npc') continue;
  const P = R.project(o.x, 1.2, o.z); if (!P.visible || Math.hypot(P.x - sx, P.y - sy) > 160) out.push([o.id, sx, sy, Math.round(P.x), Math.round(P.y), P.visible]); } return out.slice(0, 4); }'''
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true}))")
    pg.goto('http://g.local/index.html?opening'); pg.wait_for_timeout(3000)
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.evaluate("() => game.mode === 'charmake' && game.quickMake()"); pg.wait_for_timeout(500)  # (15 Dec) a first character, made
    pg.keyboard.press('Escape'); pg.wait_for_timeout(5000)
    pg.click('#opening .op-skip', no_wait_after=True); pg.wait_for_timeout(6000)
    pg.evaluate("() => { document.getElementById('boot').style.display = 'none'; game.world.loadMap('wishkeep', 'town'); }"); pg.wait_for_timeout(6000)
    for walk in [False, True]:
        if walk: pg.evaluate("() => game.world.command({ type: 'keepWalk', on: true })"); pg.wait_for_timeout(1200)
        bad = []
        for (x, z) in [(0, -50), (-20, -40), (20, -40), (0, -30), (20, -20)]:
            pg.evaluate("([x, z]) => { const p = game.world.player; p.x = p.px = x; p.z = p.pz = z; }", [x, z]); pg.wait_for_timeout(500)
            r = pg.evaluate(SCAN)
            if r: bad.append((x, z, r))
        check(not bad, ('walking the keep' if walk else 'from above') + ': a click on the north side picks no one off the screen', str(bad[:3]))
    check(not errs, 'no page errors', str(errs[:2]))
    b.close()
print(f'keepclick: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
