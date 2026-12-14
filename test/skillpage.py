"""(skills rework, 14 Dec 2026) The skill page: a tab for each advancement, passives from 0 and levelled with points.

Ko Ko: "I want the passive to be leveled rather than spawning in with it, same for every passive. Can we make a skill
page UI for every class, just like maplestory?" A level 100 Shadowdancer opens it (L), goes through the four tabs,
levels a passive with its +, and closes it with Esc. Screenshots go to the folder given second (if any).
Run: python3 -I test/skillpage.py dist [shots-folder]
"""
import pathlib, sys, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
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
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'low', volume:0, muted:true, cls:'rogue', viewSouthTold:true, sizesTold:true}))")
    pg.goto('http://g.local/index.html?opening'); pg.wait_for_timeout(3000)
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(5000)
    pg.click('#opening .op-skip', no_wait_after=True); pg.wait_for_timeout(6000)
    pg.evaluate("""() => { document.getElementById('boot').style.display = 'none'; const w = game.world, p = w.player;
      p.level = 100; p.job1 = true; p.spec = 'shadowdancer'; p.talents = {}; p.enlight = 2; p.skillPoints = 3; w.recalcStats(); w.loadMap('haven', 'town'); }""")
    pg.wait_for_timeout(3000)
    pg.keyboard.press('l'); pg.wait_for_timeout(800)
    pg.evaluate("() => { const b = document.querySelector('#talents .sk-tabs'); if (b) b.scrollIntoView(); }"); pg.wait_for_timeout(300)
    tabs = pg.eval_on_selector_all('#talents .sk-tab', 'els => els.map((e) => e.firstChild.firstChild.textContent.trim())')
    check(tabs == ['Class', 'Subclass', 'Enlightened', 'Job'], 'four tabs, one for each advancement', str(tabs))
    rows = pg.eval_on_selector_all('#talents .sk-row', 'els => els.length')
    check(rows >= 7, 'the Class tab: the bar\'s seven skills', str(rows))
    plus = pg.eval_on_selector_all('#talents .sk-row .sk-plus', 'els => els.length')
    check(plus == 7, 'every skill on the Class tab has its own level and a + (skills rework)', str(plus))
    grows = pg.eval_on_selector_all('#talents .sk-line', "els => els.filter((e) => /Grows with/.test(e.textContent)).length")
    check(grows == 0, 'nothing grows with another skill any more', str(grows))
    cds = pg.eval_on_selector_all('#talents .sk-line', 'els => els.map((e) => e.textContent)')
    check(any('No cooldown' in c for c in cds) and any('Cooldown 120 s' in c for c in cds), 'the filler says it has no cooldown, the finisher 120 s', str([c[:40] for c in cds[:7]]))
    shot(pg, '1-class')
    pg.click('#talents .sk-tab:nth-child(2)'); pg.wait_for_timeout(500)
    lv = pg.eval_on_selector_all('#talents .sk-row.passive .sk-lv', 'els => els.map((e) => e.textContent)')
    check(len(lv) >= 3 and all(x.startswith('Lv 0') for x in lv[1:4]), 'the Subclass tab: the passives start at 0', str(lv[:4]))
    shot(pg, '2-subclass')
    before = pg.evaluate("() => game.world.player.talents.p1 || 0")
    pg.evaluate("() => { const r = [...document.querySelectorAll('#talents .sk-row.passive')].find((e) => e.textContent.includes('Twin Shadows')); r.querySelector('.sk-plus').click(); }")
    pg.wait_for_timeout(400)
    after = pg.evaluate("() => game.world.player.talents.p1 || 0")
    shown = pg.evaluate("() => { const r = [...document.querySelectorAll('#talents .sk-row.passive')].find((e) => e.textContent.includes('Twin Shadows')); return r && r.querySelector('.sk-lv').textContent; }")
    check(before == 0 and after == 1 and shown and shown.startswith('Lv 1'), 'its + levels a passive, and the page shows it', f'{before} -> {after}, {shown}')
    pg.click('#talents .sk-tab:nth-child(3)'); pg.wait_for_timeout(400)
    shot(pg, '3-enlightened')
    en = pg.eval_on_selector_all('#talents .sk-name', 'els => els.map((e) => e.textContent)')
    check(any('Eclipse Gate' in x for x in en), 'the Enlightened tab: X and C', str(en))
    pg.click('#talents .sk-tab:nth-child(4)'); pg.wait_for_timeout(400)
    shot(pg, '4-job')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    check(pg.evaluate("() => document.getElementById('talents').classList.contains('hidden')"), 'Esc closes it')
    check(not errs, 'no page errors', str(errs[:2]))
    b.close()
print(f'skillpage: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
