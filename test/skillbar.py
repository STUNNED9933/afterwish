# (2.69.2) The skill bar has no empty places: it is as big as the skills a hero has. Ko Ko, 26 December 2026: "please don't leave empty slots in the skill UI box ...
# prefer shrinking and expanding as more skills unlocked". python3 -I test/skillbar.py dist
import pathlib, urllib.parse, mimetypes, json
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
LOOK = """() => {
  const vis = (e) => !!e.offsetParent && e.getClientRects().length > 0, box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const slots = [...document.querySelectorAll('#skill-grid > .slot')].filter(vis), all = [...document.querySelectorAll('#skill-grid > .slot, #passive-strip > .slot, #abilities > .slot')].filter(vis);
  return { keys: slots.map((e) => e.dataset.slot), dead: all.filter((e) => (e.classList.contains('locked') && !e.classList.contains('can-learn')) || e.classList.contains('vacant')).map((e) => e.dataset.slot),
    slots: slots.map(box), trays: [...document.querySelectorAll('.bar-tray')].filter(vis).map(box), wrap: box(document.getElementById('skill-grid')), passives: [...document.querySelectorAll('#passive-strip > .slot')].filter(vis).length }; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1600, 'height': 900}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e) + ' ' + str(e.stack)[:400]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("window.__noWarm = true; localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'archer', viewSouthTold:true, sizesTold:true, openingSeen:true, tutorialsOff:true}))")
    last = 0
    for cls, spec, level in [('archer', None, 1), ('archer', None, 5), ('archer', None, 14), ('archer', 'windrunner', 35), ('mage', 'leymage', 60), ('warrior', 'samurai', 120)]:
        pg.goto('http://g.local/index.html'); pg.wait_for_function('() => window.game', timeout=120000); pg.wait_for_timeout(1500)
        pg.evaluate("([cls, spec, level]) => game.realmMake({ cls, spec, level, gear: 'typical', story: true }, { map: 'town' })", [cls, spec, level])
        pg.wait_for_timeout(1200); pg.wait_for_function("() => typeof game !== 'undefined' && game.mode === 'play' && document.getElementById('boot').classList.contains('gone')", timeout=200000); pg.wait_for_timeout(1500)
        v = pg.evaluate(LOOK); name = f'{spec or cls} {level}'
        check(f'{name}: nothing locked or empty on the bar', not v['dead'], v['dead'] or ' '.join(v['keys']))
        # (2.76.0) the bar has no trays any more: every row starts at the same place, and closes up with no hole in it
        rows = {}
        for b_ in v['slots']: rows.setdefault(round(b_[1] / 6), []).append(b_)
        rows = [sorted(r) for r in rows.values()]; first = min(r[0][0] for r in rows) if rows else 0
        snug = all(abs(r[0][0] - first) < 3 and all(y[0] - x[2] < 20 for x, y in zip(r, r[1:])) for r in rows)
        check(f'{name}: its rows start together, with no hole in them', snug, [[round(b_[0]) for b_ in r] for r in rows])
        check(f'{name}: at least as many as before', len(v['keys']) >= last, len(v['keys'])); last = len(v['keys'])
    check('a hero of 120 has the bar in full', last >= 10, last)
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
sys.exit(1 if fails else 0)
