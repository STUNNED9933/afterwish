# (2.6.1) Expeditions, offline: locked below 100, the camp, Seals by the clock, a voucher bought. python3 -I test/expedition.py dist
import pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright
import sys
ROOT = pathlib.Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'dist')
def handle(route):
    p = urllib.parse.urlparse(route.request.url).path.lstrip('/') or 'index.html'
    try: route.fulfill(path=str(ROOT / p), content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
    except Exception: route.fulfill(status=404, body='')
def dock(pg, sel):
    """(2.77.0) a button of the dock, or of its More tray, as a player finds it"""
    if not pg.is_visible(sel): pg.click('#btn-more'); pg.wait_for_timeout(250)
    pg.click(sel)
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
    pg.wait_for_function("() => !game.scene.state().load", timeout=90000)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 40; w.recalcStats(); }")
    pg.wait_for_timeout(1300)
    # (2.6.3) a button waits until its system applies: none below 100 on an account with no hero there (the window still says when)
    check('below 100, with no hero of the account there: no Expedition button', not pg.is_visible('#btn-exped'))
    pg.evaluate("() => game.panel('expedition')"); pg.wait_for_timeout(700)
    check('below 100: it says when it opens', 'level 100' in pg.inner_text('#exped-body'), pg.inner_text('#exped-body')[:120])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    pg.evaluate("() => { const w = game.world, p = w.player; p.level = 125; w.recalcStats(); }"); pg.wait_for_timeout(1300)
    dock(pg, '#btn-exped'); pg.wait_for_timeout(700)
    check('the camp opens at 125', pg.is_visible('#expedition .xp-chest'))
    pg.evaluate("() => { const S = JSON.parse(localStorage.getItem('afterwish-expedition-v1')); S.at -= 8 * 3600e3; localStorage.setItem('afterwish-expedition-v1', JSON.stringify(S)); }")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300); dock(pg, '#btn-exped'); pg.wait_for_timeout(800)
    shot = pg.screenshot(path='/tmp/exped.png')
    pg.click('#expedition [data-xp-collect]'); pg.wait_for_timeout(600)
    coins = pg.evaluate("() => JSON.parse(localStorage.getItem('afterwish-expedition-v1')).coins")
    check('eight hours away: Seals to collect', coins > 150, coins)
    lv, ex = pg.evaluate("() => [game.world.player.level, game.world.player.exp]")
    pg.click('#expedition [data-xp-buy="voucher"]'); pg.wait_for_timeout(600)
    lv2, ex2 = pg.evaluate("() => [game.world.player.level, game.world.player.exp]")
    check('a voucher bought: EXP on the hero', lv2 > lv or ex2 > ex, (lv, ex, lv2, ex2))
    pg.screenshot(path='/tmp/exped2.png')
    # (2.6.2) its quest and its guide, like fishing's
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.evaluate("() => game.talk('wren')"); pg.wait_for_timeout(800)
    # (a test hero has not walked the story, so Wren offers it first: the quest is taken as her button takes it)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.evaluate("() => game.world.command({ type: 'acceptQuest', id: 'expedition' })")
    took = True
    pg.wait_for_timeout(1500)
    check('Elder Wren\'s Out on Expedition starts its guide', took and pg.evaluate("() => game.tutor.active") == 'expedition', pg.evaluate("() => game.tutor.active"))
    dock(pg, '#btn-exped'); pg.wait_for_timeout(1000)
    check('the button opens it, and the guide goes on there', pg.evaluate("() => [game.mode, game.tutor.step]") == ['expedition', 1], pg.evaluate("() => [game.mode, game.tutor.step]"))
    pg.click('#tutor .tu-next'); pg.wait_for_timeout(500)
    pg.evaluate("() => { const S = JSON.parse(localStorage.getItem('afterwish-expedition-v1')); S.at -= 2 * 3600e3; localStorage.setItem('afterwish-expedition-v1', JSON.stringify(S)); }")
    pg.click('#expedition [data-xp-collect]', force=True) if pg.query_selector('#expedition [data-xp-collect]:not([disabled])') else pg.evaluate("() => document.querySelector('#expedition [data-xp-collect]').click()")
    pg.wait_for_timeout(900)
    check('collecting: the quest is done, and the guide shows the stores', pg.evaluate("() => game.tutor.step") == 3 and pg.evaluate("() => game.world.questState('expedition')") == 'ready', pg.evaluate("() => [game.tutor.step, game.world.questState('expedition')]"))
    pg.click('#tutor .tu-next'); pg.wait_for_timeout(400); pg.click('#tutor .tu-next'); pg.wait_for_timeout(600)
    check('done, and remembered', pg.evaluate("() => game.tutor.active") is None and 'expedition' in pg.evaluate("() => JSON.parse(localStorage.getItem('stunned-arena-settings-v1')).tutSeen"))
    check('no page errors', not errs, errs[:3])
    b.close()
print('FAILED' if fails else 'ALL PASSED')
