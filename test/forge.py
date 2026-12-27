"""(gear rework, stage 8, 14 Dec 2026) The gear screens for the new sources: the Forge tab (crafting, the Boss Coin
shop, the account's storage), the Eternal weapon's waking in the Eternal tab, a boss room's door stone, a rune.
Run: python3 -I test/forge.py dist [shots-folder]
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
    pg.add_init_script("localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({graphics:'lowest', volume:0, muted:true, cls:'warrior', viewSouthTold:true, sizesTold:true, openingSeen:true}))")
    pg.goto('http://g.local/index.html'); pg.wait_for_timeout(3000)
    pg.click('#btn-explore'); pg.wait_for_timeout(800)
    pg.evaluate("() => game.mode === 'charmake' && game.quickMake()"); pg.wait_for_timeout(4000)  # (2.77.0: straight into town, not through the opening)
    pg.evaluate("""() => { document.getElementById('boot').style.display = 'none'; const w = game.world, p = w.player;
      p.level = 60; p.job1 = true; p.tiersOpen = { 10: true, 30: true, 50: true }; p.misc.ore30 = 20; p.gold = 1e6; p.misc.coin = 5; w.recalcStats(); w.loadMap('haven', 'town'); }""")
    pg.wait_for_timeout(2500)
    # (2.6.3) Wren's scene, after the opening: keys wait while it plays, and Esc skips it (then her window: Esc again)
    for _ in range(2):
        if pg.evaluate("() => game.scene.on || game.mode === 'talk'"): pg.keyboard.press('Escape'); pg.wait_for_timeout(700)
    pg.evaluate("() => game.act({ type: 'unequip', slot: 'weapon' })"); pg.wait_for_timeout(300)  # (something in the bag to put away)
    pg.keyboard.press('Tab'); pg.wait_for_timeout(800)
    pg.click('#tab-forge'); pg.wait_for_timeout(500)
    heads = pg.eval_on_selector_all('#forge h3', 'els => els.map((e) => e.textContent)')
    check(len(heads) == 1 and heads[0].startswith('Storage'), 'the Storage tab: storage and nothing else (crafting is at Bram\'s, the coins at the shops)', str(heads))
    shot(pg, '1-forge')
    bag0 = pg.evaluate("() => game.world.player.bag.length")
    pg.evaluate("() => { const g = document.querySelectorAll('#forge .fg-grid')[1]; g.querySelector('.fg-cell').click(); }"); pg.wait_for_timeout(500)
    stash = pg.evaluate("() => game.world.player.stash.items.length")
    check(stash == 1, "a piece put in the account's storage from the bag", str(stash))
    shot(pg, '2-stored')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    # the Eternal weapon's waking, in the Eternal tab
    pg.evaluate("() => { const p = game.world.player; p.level = 200; game.world.recalcStats(); }"); pg.wait_for_timeout(300)
    pg.keyboard.press('Tab'); pg.wait_for_timeout(800)
    pg.evaluate("() => document.getElementById('tab-eternal').click()"); pg.wait_for_timeout(500)
    wake = pg.evaluate("() => { const e = document.querySelector('#eternal .et-wake'); return e && e.textContent; }")
    check(bool(wake) and 'waking' in wake, "the Eternal tab shows the weapon's waking", str(wake)[:80])
    shot(pg, '3-eternal')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    # a boss room's door stone
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 45; p.bossKills.boss = 1; w.recalcStats(); w.loadMap('wardengate', 'keep'); }"); pg.wait_for_timeout(2500)
    card = pg.evaluate("() => !document.getElementById('lair-pick').classList.contains('hidden') && document.getElementById('lair-pick-name').textContent")
    check(bool(card), 'a boss beaten before: the door stone asks Normal or Hard', str(card))
    shot(pg, '4-door')
    pg.click('#lair-pick button[data-diff="hard"]'); pg.wait_for_timeout(500)
    hard = pg.evaluate("() => { const e = game.world.enemies.find((x) => x.def.boss); return e && e.lairDiff; }")
    check(hard == 'hard' and pg.evaluate("() => document.getElementById('lair-pick').classList.contains('hidden')"), 'Hard chosen: the card goes, the boss is on Hard', str(hard))
    # a rune
    pg.evaluate("() => { const w = game.world; w.loadMap('fen', 'greenwood'); w.player.level = 20; w.happening = null; w.startEvent('rune'); }"); pg.wait_for_timeout(1500)
    ev = pg.evaluate("() => document.getElementById('event-text').textContent")
    check('rune' in ev, 'a rune: the event line says what to do', ev)
    shot(pg, '5-rune')
    check(not errs, 'no page errors', str(errs[:2]))
    b.close()
print(f'forge: {ok} passed, {fail} failed')
sys.exit(1 if fail else 0)
