"""(15 Dec 2026) Character select and creation, as MapleStory's: the subclass chosen at creation, a fixed name, the
characters standing (breathing) on the select screen with Start, Create and Delete.
Run: python3 -I test/chars.py dist [shots-folder]
"""
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parent / 'helpers')); from patient import dock  # (2.77.0) waits for the loading screen, as a player does
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
SHOTS = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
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
def shot(pg, name):
    if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True); pg.screenshot(path=str(SHOTS / f'{name}.png'))
def unburnt(pg):
    """(2.77.0) the last question while a Burning event is on: the usual pace"""
    if pg.query_selector('.cm-flame .cf-no'): pg.click('.cm-flame .cf-no')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true, openingSeen:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(3000)
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    check(pg.evaluate("() => game.mode") == 'charmake', 'no characters yet: Play opens the creation page', pg.evaluate("() => game.mode"))
    thumbs = pg.eval_on_selector_all('#charmake .cm-thumb', 'els => els.map((e) => e.dataset.spec)')
    check(len(thumbs) == 15, 'all fifteen subclasses to choose from', str(len(thumbs)))
    pg.click('#charmake .cm-thumb[data-spec="shadowdancer"]'); pg.wait_for_timeout(500)
    check(pg.evaluate("() => document.querySelector('#charmake .cm-card h2').textContent") == 'Shadowdancer', 'picking one shows it large, with what it is')
    anim = pg.evaluate("() => getComputedStyle(document.querySelector('#charmake .cm-art img')).animationName")
    check(anim == 'ch-breathe', 'it breathes (a still pose, moving a little)', anim)
    shot(pg, '1-make')
    pg.click('#charmake .cm-make'); pg.click('.wardrobe [data-apply]'); pg.wait_for_timeout(300)
    pg.fill('.wardrobe .cm-name input', 'x'); pg.click('.wardrobe .cm-ok'); pg.wait_for_timeout(300)
    check(pg.evaluate("() => game.mode") == 'charmake', 'a name too short is refused')
    pg.fill('.wardrobe .cm-name input', 'Kiri'); pg.click('.wardrobe .cm-ok'); pg.wait_for_timeout(400); unburnt(pg); pg.wait_for_timeout(1200)
    sv = pg.evaluate("() => JSON.parse(localStorage.getItem('stunned-arena-save-v1-shadowdancer') || 'null')")
    check(sv and sv['path'] == 'shadowdancer' and sv['name'] == 'Kiri' and sv['cls'] == 'rogue', 'made: a rogue on the Shadowdancer path, named Kiri', str(sv and {k: sv[k] for k in ('cls', 'path', 'name', 'key')}))
    check(pg.evaluate("() => game.mode") == 'chars', 'then the select screen')
    # a second: a warrior
    pg.click('#chars .ch-create'); pg.wait_for_timeout(500)
    made = pg.evaluate("() => (document.querySelector('#charmake .cm-thumb[data-spec=\"shadowdancer\"] em') || {}).textContent")
    check(made == 'Yours', 'a path you have one of says so (a second may be made: 2.4)', made)
    pg.click('#charmake .cm-thumb[data-spec="bulwark"]'); pg.wait_for_timeout(300)
    pg.click('#charmake .cm-make'); pg.click('.wardrobe [data-apply]'); pg.fill('.wardrobe .cm-name input', 'Tor'); pg.click('.wardrobe .cm-ok'); pg.wait_for_timeout(400); unburnt(pg); pg.wait_for_timeout(1200)
    stands = pg.eval_on_selector_all('#chars .ch-stand[data-key]', 'els => els.map((e) => e.dataset.key)')
    # (19 Dec) The roster has one entry per hero, with one shared stage and a slot count.
    check(sorted(stands) == ['bulwark', 'shadowdancer'] and pg.is_enabled('#chars .ch-create') and pg.locator('#chars .ch-stage').count() == 1, 'two selectable characters and space to make more', str(stands))
    slots = pg.evaluate("() => document.querySelector('#chars .ch-slots').textContent")
    check('2' in slots and '15' in slots, 'the slots counted', slots)
    pg.click('#chars .ch-stand[data-key="shadowdancer"]'); pg.wait_for_timeout(400)
    panel = pg.evaluate("() => document.querySelector('#chars .ch-panel').textContent")
    check('Kiri' in panel and 'Level1' in panel.replace(' ', '').replace('\n', '') and 'Shadowdancer path' in panel, 'the chosen one: level, name and job on the panel', panel[:80])
    shot(pg, '2-select')
    pg.click('#chars .ch-start'); pg.wait_for_timeout(5000)
    st = pg.evaluate("() => ({ mode: game.mode, cls: game.world.cls, key: game.world.player.charKey, path: game.world.player.path, name: game.world.player.charName })")
    check(st['mode'] in ('play', 'town') and st['cls'] == 'rogue' and st['key'] == 'shadowdancer' and st['name'] == 'Kiri', 'Start: into the world as that character', str(st))
    # the path: at level 30 only it can be chosen
    r = pg.evaluate("""() => { const w = game.world, p = w.player; p.level = 30; p.job1 = true; w.specNeedsTrial = () => false; w.command({ type: 'chooseSpec', id: 'assassin' }); w.runCommands(); const a = p.spec; w.command({ type: 'chooseSpec', id: 'shadowdancer' }); w.runCommands(); return [a, p.spec]; }""")
    check(r[0] is None and r[1] == 'shadowdancer', 'at level 30 it becomes the subclass it was made for, and no other', str(r))
    check(not errs, 'no page errors', str(errs[:2]))
    b.close()
print(f'chars: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
