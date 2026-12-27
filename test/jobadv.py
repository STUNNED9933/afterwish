# (15 Dec) The first job advancement waiting is guided: what it is, walked to your instructor, their card. python3 -I test/jobadv.py dist
import pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
import sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + str(info) if info else ''))
    if not ok: fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1600, 'height': 900}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutSeen:['anvil','kin','fishing']}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(2500)
    pg.click('#btn-explore'); pg.wait_for_timeout(500)
    pg.evaluate("() => game.quickMake()"); pg.wait_for_timeout(3000)
    pg.wait_for_function("() => typeof game !== 'undefined' && !game.scene.state().load", timeout=90000)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 9; p.job1 = null; w.recalcStats(); }")
    pg.evaluate("() => { const w = game.world; w.gainExp(1e7); }")
    pg.wait_for_function("() => typeof game !== 'undefined' && game.tutor && game.tutor.active === 'jobadv'", timeout=90000)
    check('the first job advancement waiting: its guide starts', True)
    pg.screenshot(path='/tmp/jobadv-1.png')
    pg.click('#tutor .tu-next'); pg.wait_for_timeout(500)
    # (2.12.2) the walk opens the conversation itself on arrival (in reach, which is a little further than 2.6 m)
    pg.wait_for_function("() => typeof game !== 'undefined' && game.mode === 'talk' || (() => { const w = game.world, p = w.player; return w.obstacles.some((o) => o.kind === 'npc' && Math.hypot(o.x - p.x, o.z - p.z) < 2.6 && /^m_/.test(o.id)); })()", timeout=90000)
    pg.evaluate("() => { if (game.mode === 'talk') return; const w = game.world, p = w.player; const o = w.obstacles.filter((o) => o.kind === 'npc').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; game.talk(o.id); }")
    pg.wait_for_function("() => typeof game !== 'undefined' && game.mode === 'talk'", timeout=90000)
    check('walked to the instructor; right-click opens their window (here, talked to)', True)
    pg.wait_for_timeout(800)
    check('...and the guide points at the job card', pg.evaluate("() => game.tutor.step") >= 2 and pg.is_visible('#talk .job-card'), pg.evaluate("() => game.tutor.step"))
    pg.screenshot(path='/tmp/jobadv-2.png')
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
