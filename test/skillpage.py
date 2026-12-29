"""(skills rework, 14 Dec 2026) The skill page: a tab for each advancement, passives from 0 and levelled with points.

Ko Ko: "I want the passive to be leveled rather than spawning in with it, same for every passive. Can we make a skill
page UI for every class, just like maplestory?" A level 100 Shadowdancer opens it (L), goes through the four tabs,
learns skills job by job in MapleStory's skill window, and closes it with Esc. Screenshots go to the folder given second (if any).
Run: python3 -I test/skillpage.py dist [shots-folder]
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
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_context(viewport={'width': 1366, 'height': 820}).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.route('http://g.local/**', handle)
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'rogue', viewSouthTold:true, sizesTold:true, openingSeen:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(3000)
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.evaluate("() => game.mode === 'charmake' && game.quickMake()"); pg.wait_for_timeout(4000)  # (2.77.0: straight into town, not through the opening)
    pg.evaluate("""() => { document.getElementById('boot').style.display = 'none'; const w = game.world, p = w.player;
      p.level = 100; p.job1 = true; p.spec = 'shadowdancer'; p.talents = {}; p.enlight = 2; p.skillPoints = 3; w.recalcStats(); w.loadMap('haven', 'town'); }""")
    pg.wait_for_timeout(3000)
    pg.keyboard.press('l'); pg.wait_for_timeout(800)
    pg.evaluate("() => { const b = document.querySelector('#talents .sk-tabs'); if (b) b.scrollIntoView(); }"); pg.wait_for_timeout(300)
    names = "els => els.map((e) => e.textContent)"
    tab = lambda n: (pg.click(f'#talents .sk-tab:nth-child({n})'), pg.wait_for_timeout(400))
    row = lambda name: f"[...document.querySelectorAll('#talents .sk-row')].find((e) => e.querySelector('.sk-name').textContent.startsWith({name!r}))"
    tabs = pg.eval_on_selector_all('#talents .sk-tab', 'els => els.map((e) => e.firstChild.textContent.trim())')
    check(tabs == ['1st Job', '2nd Job', '3rd Job', '4th Job', '5th Job'], 'a tab for each job, MapleStory\'s way', str(tabs))
    on = pg.eval_on_selector('#talents .sk-tab.on', 'e => e.firstChild.textContent')
    check(on == '4th Job', 'a level 100 hero opens on the latest job reached', on)
    pool = pg.eval_on_selector('#talents .sk-pool span', 'e => e.textContent')
    check(pool.replace(' ', '') == 'SP2', 'each job its own points: the 4th Job, just begun, has 2 to spend', pool)
    badges = pg.eval_on_selector_all('#talents .sk-tab .sk-badge', 'els => els.map((e) => e.textContent)')
    # (2.82.0) 118: Pirouette is a skill of its own. (2.6.3) since 2.5.1 each job's points are exactly its skills' cost (117, 115, 76 for a Shadowdancer): this still said 120, 126, 80
    check(badges == ['117', '118', '76', '2'], 'each tab shows the points its own job has left (none came spent)', str(badges))
    shot(pg, '1-fourth')
    tab(1)
    lv = pg.evaluate(f"() => [...document.querySelectorAll('#talents .sk-row')].map((e) => e.querySelector('.sk-name').textContent.split(' ').slice(0, 2).join(' ') + ' ' + e.querySelector('.sk-lv').textContent)")
    check(len(lv) == 9, 'the 1st Job: seven skills and two passives', str(lv))
    check(sum(1 for x in lv if 'Lv. 1/' in x) == 3 and sum(1 for x in lv if 'Lv. 0/' in x) == 6, 'the first three skills come at level 1; the rest wait for points (not every slot is open)', str(lv))
    r0 = pg.evaluate("() => game.world.abilityUnlocked('r')")
    rname = pg.evaluate("() => game.world.kit.r.name")
    pg.evaluate(f"() => {row(rname)}.querySelector('.sk-plus').click()"); pg.wait_for_timeout(400)
    r1 = pg.evaluate("() => game.world.abilityUnlocked('r')")
    shown = pg.evaluate(f"() => {row(rname)}.querySelector('.sk-lv').textContent")
    check(not r0 and r1 and shown.startswith('Lv. 1/'), 'one click learns the ultimate at level 1 (one level, not all of them), and its key opens', f'{rname}: {r0} -> {r1}, {shown}')
    shot(pg, '2-first')
    tab(2)
    pg.evaluate(f"() => {row('Starglass Kunai I')}.querySelector('.sk-plus').dispatchEvent(new MouseEvent('click', {{ shiftKey: true, bubbles: true }}))"); pg.wait_for_timeout(400)
    k1 = pg.evaluate(f"() => {row('Starglass Kunai I')}.querySelector('.sk-lv').textContent")
    check(k1 == 'Lv. 20/20', 'Shift-click: as many levels as it takes', k1)
    before = pg.evaluate("() => game.world.player.talents.p1 || 0")
    pg.evaluate(f"() => {row('Twin Shadows')}.querySelector('.sk-plus').click()"); pg.wait_for_timeout(400)
    after = pg.evaluate("() => game.world.player.talents.p1 || 0")
    check(before == 0 and after == 1, 'a passive starts at 0, and a click gives it a level', f'{before} -> {after}')
    shot(pg, '3-second')
    tab(3)
    en = pg.eval_on_selector_all('#talents .sk-name', names)
    check(any(x.startswith('Starglass Kunai II') for x in en), 'the 3rd Job: Starglass Kunai II', str(en))
    tab(5)
    n5 = pg.eval_on_selector_all('#talents .sk-note', names)
    check(any('level 200' in x for x in n5), 'the 5th Job tab says it comes at level 200', str(n5))
    pg.evaluate("() => { game.world.player.treeRefund = true; }")
    tab(4)
    seen = pg.eval_on_selector_all('#talents .sk-refund', 'els => els.length')
    pg.click('#talents .sk-refund button'); pg.wait_for_timeout(400)
    gone = pg.eval_on_selector_all('#talents .sk-refund', 'els => els.length')
    check(seen == 1 and gone == 0 and not pg.evaluate("() => game.world.player.treeRefund"), 'the points-back notice shows once, and Got it puts it away', f'{seen} {gone}')
    pg.click('#talents .sk-pool .ms-auto'); pg.wait_for_timeout(500)
    left = pg.evaluate("() => [game.world.tabPoints('j4'), game.world.tabPoints('j3')]")
    cds = pg.eval_on_selector_all('#talents .sk-row', 'els => els.map((e) => e.dataset.line)')
    check(left[0] == 0 and left[1] > 0, 'Auto Assign spends this job\'s points, and only this job\'s', str(left))
    check(any('No cooldown' in c for c in cds) and any('Cooldown 120 s' in c for c in cds), 'the 4th Job: the filler has no cooldown, the finisher 120 s', str([c[:40] for c in cds[:8]]))
    shot(pg, '4-fourth-full')
    pg.hover('#talents .sk-row .sk-icon'); pg.wait_for_timeout(300)
    tab(1); pg.wait_for_timeout(300)
    stuck = pg.evaluate("() => { const t = document.getElementById('tooltip'); return !!t && !t.classList.contains('hidden') && getComputedStyle(t).display !== 'none' && t.textContent.length > 0; }")
    check(not stuck, 'a tooltip does not stay behind when the page is drawn again')
    hid = pg.evaluate("() => document.querySelector('#abilities > .slot[data-slot=\"fifth\"]').classList.contains('hidden')")
    tab(5)
    n5 = pg.eval_on_selector_all('#talents .sk-name', names)
    check(hid and not n5, 'level 100: the 5th Job is neither on the bar nor named (no spoilers)', str(n5))
    pg.evaluate("() => { const w = game.world; w.player.level = 200; w.recalcStats(); }"); pg.wait_for_timeout(300)
    tab(5); pg.wait_for_timeout(300)
    n5 = pg.eval_on_selector_all('#talents .sk-name', names)
    check(any(x.startswith('Thousand Shadows') for x in n5), 'level 200: the 5th Job tab has its skill', str(n5))
    shot(pg, '5-fifth')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(600)
    shown = pg.evaluate("() => !document.querySelector('#abilities > .slot[data-slot=\"fifth\"]').classList.contains('hidden')")
    key = pg.evaluate("() => document.querySelector('#abilities > .slot[data-slot=\"fifth\"] kbd').textContent")
    check(shown and key == '3', 'and its own place on the bar, beside the T, on 3', key)
    shot(pg, '6-bar')
    # (skills rework) a Boss Hall fight's thirty minutes, shown under the boss's bar
    pg.evaluate("() => { for (const id of ['hp_lantern1', 'hp_lantern2', 'hp_lantern3']) game.world.player.quests[id] = { s: 'done', n: 1 }; game.world.command({ type: 'bossHall', id: 'lantern', diff: 'normal' }); }")  # (2.14.0) its road walked; pg.wait_for_timeout(4000)
    try: pg.wait_for_function("() => { const c = document.getElementById('boss-clock'); return c && !c.classList.contains('hidden'); }", timeout=15000)  # (2.92.0) a busy machine is slow to open the hall
    except Exception: pass
    clock = pg.evaluate("() => { const c = document.getElementById('boss-clock'); return c && !c.classList.contains('hidden') ? document.getElementById('boss-clock-t').textContent : null; }")
    check(clock is not None and (clock.startswith('29:') or clock == '30:00'), 'a Boss Hall fight shows its thirty minutes running down', str(clock))
    shot(pg, '7-clock')
    pg.keyboard.press('l'); pg.wait_for_timeout(600)
    for _ in range(4):  # (2.14.7) a test hero never met Wren: her greeting comes up over the window; skip it (Esc skips a scene first)
        if not pg.evaluate("() => !!document.querySelector('#moment.on')"): break
        pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    if pg.evaluate("() => game.mode") != 'talents': pg.evaluate("() => game.panel('talents')"); pg.wait_for_timeout(600)
    # (14 Dec) Link Skills: a pop-up from the skill window, in Mastery's place; Esc closes the pop-up first, then the window
    pg.evaluate("() => { game.world.player.lives = { warrior: { prim: [], links: { berserker: 200 } } }; game.world.recalcStats(); }")
    pg.click('#talents .ms-links'); pg.wait_for_timeout(500)
    rows = pg.eval_on_selector_all('#links-pop .ln-row', 'els => els.map((e) => e.className)')
    check(len(rows) == 9 and sum(1 for r in rows if ' on' in r) == 1, 'Link Skills: the nine other subclasses, the one opened slotted', str(rows))
    pg.click('#links-pop .ln-row.on .ln-btn'); pg.wait_for_timeout(400)
    check(pg.evaluate("() => game.world.linkSlotted().length") == 0, 'Remove takes it out of its slot')
    shot(pg, '8-links')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    check(pg.evaluate("() => document.getElementById('links-pop').classList.contains('hidden') && !document.getElementById('talents').classList.contains('hidden')"), 'Esc closes the pop-up first')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    check(pg.evaluate("() => document.getElementById('talents').classList.contains('hidden')"), 'Esc closes it')
    check(not errs, 'no page errors', str(errs[:2]))
    b.close()
print(f'skillpage: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
